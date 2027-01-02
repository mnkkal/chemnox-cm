import { useEffect, useState } from 'react';
import { FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { Box } from '../components/gluestack/box';
import { HStack } from '../components/gluestack/hstack';
import { Image } from '../components/gluestack/image';
import { Pressable } from '../components/gluestack/pressable';
import { Spinner } from '../components/gluestack/spinner';
import { Text } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import { AppButton, Badge, Card, EmptyState, Field, Headline, LoadingBlock, Row, Screen } from '../components/ui';
import { colors, spacing } from '../theme/theme';
import type { Product, ProductBatch } from '../types';

const PAGE_SIZE = 50;

function useDebounced(value: string, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function ProductsScreen() {
  const navigation = useNavigation<any>();
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const search = useDebounced(text.trim());

  const products = useInfiniteQuery({
    queryKey: ['v1-products', search],
    queryFn: async ({ pageParam, signal }) => {
      if (search) {
        const res = await api.searchProducts(search, signal);
        return { products: res.products, total: res.products.length, page: 1 };
      }
      return api.productsPage(pageParam, PAGE_SIZE, signal);
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (search) return undefined;
      const loaded = allPages.reduce((sum, p) => sum + p.products.length, 0);
      return loaded < lastPage.total ? lastPage.page + 1 : undefined;
    },
  });

  if (selected) {
    return <ProductBatches product={selected} onBack={() => setSelected(null)} />;
  }

  const items = products.data?.pages.flatMap((page) => page.products) ?? [];
  const total = products.data?.pages[0]?.total;
  const noPrices = items.length > 0 && !items.some(hasPrice);

  const header = (
    <VStack space="xl" className="pb-1">
      <Headline text="Browse Chemnox" mark={total === undefined ? '…' : `${total} ${total === 1 ? 'product' : 'products'}`} />
      <Field
        label="Search"
        icon="search"
        value={text}
        onChangeText={setText}
        placeholder="Product name or SKU"
        autoCorrect={false}
        returnKeyType="search"
      />
      {noPrices ? (
        <HStack space="md" className="rounded-3xl bg-peach p-4">
          <Feather name="info" size={20} color={colors.warning} style={{ marginTop: 2 }} />
          <VStack space="xs" className="flex-1">
            <Text className="font-semibold">Prices not set yet</Text>
            <Text size="sm" className="text-muted-foreground">The API returns no price for these products. You can still scan codes and log farmer demos.</Text>
          </VStack>
        </HStack>
      ) : null}
    </VStack>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['left', 'right', 'bottom']}>
      <FlatList
        data={items}
        keyExtractor={(product) => String(product.id)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: spacing.sm, paddingBottom: spacing.xl, gap: spacing.md, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            onViewBatches={() => setSelected(item)}
            onLogDemo={() => navigation.navigate('ProductDemo', { product: { sku: item.sku, name: item.name } })}
          />
        )}
        refreshing={products.isRefetching && !products.isFetchingNextPage}
        onRefresh={() => products.refetch()}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (products.hasNextPage && !products.isFetching && !products.isError) products.fetchNextPage();
        }}
        ListEmptyComponent={
          products.isPending ? <LoadingBlock label="Loading products..." />
            : products.isError ? null
              : <EmptyState icon="package" title="No products found" message={search ? 'Try another name or SKU.' : undefined} />
        }
        ListFooterComponent={
          products.isError ? (
            <Card>
              <Text bold>Could not load products</Text>
              <Text size="sm" className="text-muted-foreground">Check your connection and try again.</Text>
              <AppButton
                label="Try again"
                variant="secondary"
                loading={products.isFetching}
                onPress={() => (products.isFetchNextPageError ? products.fetchNextPage() : products.refetch())}
              />
            </Card>
          ) : products.isFetchingNextPage ? <Spinner color={colors.primary} /> : null
        }
      />
    </SafeAreaView>
  );
}

function hasPrice(product: Product) {
  const num = Number(product.price);
  return product.price !== null && product.price !== undefined && product.price !== '' && !Number.isNaN(num) && num > 0;
}

function ProductCard({ product, onViewBatches, onLogDemo }: {
  product: Product;
  onViewBatches: () => void;
  onLogDemo: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = product.image;

  return (
    <Pressable
      onPress={onViewBatches}
      accessibilityLabel={`${product.name}, view batches`}
      className="flex-row items-center gap-4 rounded-3xl border border-outline bg-card p-4 active:bg-muted"
    >
      <Box className="h-20 w-16 items-center justify-center">
        {image && !imageFailed ? (
          <Image source={{ uri: image }} size="full" resizeMode="contain" alt={product.name} onError={() => setImageFailed(true)} />
        ) : <Feather name="image" size={28} color={colors.muted} />}
      </Box>
      <VStack space="xs" className="flex-1">
        <Text className="font-semibold">{product.name}</Text>
        <Text size="xs" className="text-muted-foreground">{product.sku}{typeof product.stock === 'number' ? ` · Stock: ${product.stock}` : ''}</Text>
        {product.description ? (
          <Text size="xs" className="text-muted-foreground" numberOfLines={1}>{product.description}</Text>
        ) : null}
        <HStack className="flex-wrap items-center justify-between gap-2 pt-1">
          {hasPrice(product) ? <Text bold>{`₹${product.price}`}</Text> : <Badge label="Price not set" tone="warning" />}
          <Pressable
            onPress={onLogDemo}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={`Log a demo of ${product.name}`}
            className="min-h-9 justify-center rounded-full bg-primary px-4 active:opacity-80"
          >
            <Text size="xs" className="font-semibold text-primary-foreground">Log Demo</Text>
          </Pressable>
        </HStack>
      </VStack>
    </Pressable>
  );
}

function ProductBatches({ product, onBack }: { product: Product; onBack: () => void }) {
  const batches = useQuery({
    queryKey: ['batches', product.id],
    queryFn: () => api.batchDetails(product.id),
  });

  return (
    <Screen background={colors.surface} edges={['left', 'right']} title={product.name} subtitle={`SKU: ${product.sku}`}>
      {batches.isLoading ? <LoadingBlock label="Loading batch details..." /> : null}
      {batches.isError ? <EmptyState title="Could not load batches" message="Check your connection and try again." /> : null}
      {batches.data?.batches.length === 0 ? <EmptyState title="No batches found" message="This product has no traceability records." /> : null}
      {batches.data?.batches.map((batch: ProductBatch) => (
        <Card key={batch.id}>
          <Row>
            <Badge label={batch.status ?? 'unknown'} tone={batch.status === 'active' ? 'success' : 'neutral'} />
            <Text bold>{batch.batch_code}</Text>
          </Row>
          {batch.manufacturer_date ? <Text size="sm" className="text-muted-foreground">Mfg: {batch.manufacturer_date}</Text> : null}
          {batch.expiry_date ? <Text size="sm" className="text-muted-foreground">Exp: {batch.expiry_date}</Text> : null}
          {batch.mrp ? <Text bold>MRP: ₹{batch.mrp}</Text> : null}
          {batch.quantity ? <Text size="sm" className="text-muted-foreground">Qty: {batch.quantity}</Text> : null}
        </Card>
      ))}
      <AppButton label="Back to products" onPress={onBack} variant="ghost" />
    </Screen>
  );
}

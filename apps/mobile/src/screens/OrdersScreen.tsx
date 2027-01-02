import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDay, shortDay } from '../utils/dates';
import { api } from '../api/client';
import { HStack } from '../components/gluestack/hstack';
import { Text as GText } from '../components/gluestack/text';
import { PickerModal } from '../components/PickerModal';
import { ShopsOrdersHeader } from '../components/ShopsOrdersHeader';
import { AppButton, Badge, Card, EmptyState, Field, LoadingBlock, Row, Screen } from '../components/ui';
import { colors, spacing } from '../theme/theme';
import type { Order, Product, Shop } from '../types';

type CartItem = {
  product_id: number;
  name: string;
  sku: string;
  qty: number;
  price: number;
};

type TabParamList = { Orders: { editOrderId?: number } | undefined };

export function OrdersScreen() {
  const queryClient = useQueryClient();
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<TabParamList, 'Orders'>>();
  const orders = useQuery({ queryKey: ['orders'], queryFn: api.orders });
  const products = useQuery({ queryKey: ['products'], queryFn: api.products });
  const shops = useQuery({ queryKey: ['shops'], queryFn: api.shops });

  const [showForm, setShowForm] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<number | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerMobile, setCustomerMobile] = useState('');
  const [selectedShopId, setSelectedShopId] = useState<number | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showShopPicker, setShowShopPicker] = useState(false);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');
  const [customerItems, setCustomerItems] = useState<Array<{ id: number; label: string; sublabel: string }>>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const customerSearch = useQuery({
    queryKey: ['customers', 'search', customerQuery],
    queryFn: () => api.customerSearch(customerQuery),
    enabled: customerQuery.length >= 2,
  });

  useEffect(() => {
    const editId = route.params?.editOrderId;
    if (editId) {
      setEditingOrderId(editId);
      setShowForm(true);
      navigation.setParams({ editOrderId: undefined });
    }
  }, [route.params?.editOrderId]);

  const orderDetailForEdit = useQuery({
    queryKey: ['order', editingOrderId],
    queryFn: () => api.orderDetail(editingOrderId!),
    enabled: !!editingOrderId,
  });

  useEffect(() => {
    if (orderDetailForEdit.data?.order) {
      const o = orderDetailForEdit.data.order;
      setCustomerName(o.customer_first_name ?? '');
      setCustomerEmail(o.customer_email ?? '');
      setCustomerMobile(o.customer_mobile ?? '');
      setSelectedShopId(o.shop_id ?? null);
      setCart((o.items ?? []).map((i: any) => ({
        product_id: i.product_id ?? 0, name: i.name, sku: i.sku,
        qty: i.qty ?? 1, price: Number(i.price ?? 0),
      })));
      setShowForm(true);
    }
  }, [orderDetailForEdit.data]);

  const selectedShop = shops.data?.shops.find((s: Shop) => s.id === selectedShopId);

  const validationErrors = useMemo(() => {
    const errs: string[] = [];
    if (!customerName.trim()) errs.push('Customer name is required');
    if (!customerEmail.trim()) errs.push('Customer email is required');
    if (cart.length === 0) errs.push('Add at least one product');
    return errs;
  }, [customerName, customerEmail, cart]);

  const subTotal = useMemo(() => cart.reduce((sum, item) => sum + item.qty * item.price, 0), [cart]);

  const addToCart = (productId: number) => {
    const product = products.data?.products.find((p: Product) => p.id === productId);
    if (!product) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product_id === productId);
      if (existing) return prev.map((i) => (i.product_id === productId ? { ...i, qty: i.qty + 1 } : i));
      return [...prev, { product_id: productId, name: product.name, sku: product.sku, qty: 1, price: Number(product.price ?? 0) }];
    });
  };

  const updateCartItem = (productId: number, field: 'qty' | 'price', value: string) => {
    setCart((prev) => prev.map((i) => (i.product_id === productId ? { ...i, [field]: Number(value) || 0 } : i)));
  };

  const removeCartItem = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.product_id !== productId));
  };

  const create = useMutation({
    mutationFn: () => api.createOrder({
      customer_name: customerName, customer_email: customerEmail,
      customer_mobile: customerMobile || undefined, shop_id: selectedShopId ?? undefined,
      items: cart.map((i) => ({ product_id: i.product_id, qty: i.qty, price: i.price })),
    }),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      resetForm();
      navigation.navigate('OrderDetail', { orderId: data.order_id });
    },
    onError: (err: Error) => setErrors([err.message]),
  });

  const saveEdit = useMutation({
    mutationFn: () => api.updateOrder(editingOrderId!, {
      customer_name: customerName, customer_email: customerEmail,
      customer_mobile: customerMobile || undefined, shop_id: selectedShopId ?? undefined,
      items: cart.map((i) => ({ product_id: i.product_id, qty: i.qty, price: i.price })),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', editingOrderId] });
      resetForm();
    },
    onError: (err: Error) => setErrors([err.message]),
  });

  const resetForm = () => {
    setEditingOrderId(null); setCustomerName(''); setCustomerEmail('');
    setCustomerMobile(''); setSelectedShopId(null); setCart([]); setErrors([]); setShowForm(false);
    create.reset();
    saveEdit.reset();
  };

  const populateCart = (order: any) => {
    setEditingOrderId(order.id);
    setCustomerName(order.customer_first_name ?? '');
    setCustomerEmail(order.customer_email ?? '');
    setCustomerMobile(order.customer_mobile ?? '');
    setSelectedShopId(order.shop_id ?? null);
    setCart((order.items ?? []).map((i: any) => ({
      product_id: i.product_id ?? 0, name: i.name, sku: i.sku,
      qty: i.qty ?? 1, price: Number(i.price ?? 0),
    })));
    setShowForm(true);
  };

  const shopItems = useMemo(
    () => (shops.data?.shops ?? []).map((s: Shop) => ({ id: s.id, label: s.name, sublabel: `📞 ${s.mobile ?? 'N/A'} · ${s.address ?? ''}` })),
    [shops.data?.shops]
  );
  const productItems = useMemo(
    () => (products.data?.products ?? []).map((p: Product) => ({ id: p.id, label: p.name, sublabel: `SKU: ${p.sku} · ₹${p.price ?? 0} · Stock: ${p.stock ?? 0}` })),
    [products.data?.products]
  );

  const canSubmit = validationErrors.length === 0 && !create.isPending && !saveEdit.isPending;
  const disableReason = !customerName.trim() ? 'Enter customer name'
    : !customerEmail.trim() ? 'Enter customer email'
    : cart.length === 0 ? 'Add at least one product'
    : '';

  const OrderCard = ({ order }: { order: Order }) => {
    const approved = ['approved', 'processing', 'completed'].includes(order.status);
    const waiting = order.status === 'pending_approval' || order.status === 'pending';
    const failed = ['canceled', 'cancelled', 'rejected', 'closed', 'fraud'].includes(order.status);
    const units = Number(order.items_count ?? 0);
    const shop = shops.data?.shops.find((item: Shop) => item.id === order.shop_id);

    return (
      <Pressable
        onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
        accessibilityRole="button"
        accessibilityLabel={`Order ${order.increment_id ?? order.id}`}
      >
        <Card style={approved ? { backgroundColor: colors.mint, padding: 20 } : { borderWidth: 1, borderColor: colors.outline, padding: 20 }}>
          <HStack className="items-center justify-between gap-2">
            <GText size="sm" className="text-muted-foreground">#{order.increment_id ?? order.id}</GText>
            <Badge label={order.status_label ?? order.status} tone={waiting ? 'warning' : approved ? 'success' : failed ? 'danger' : 'neutral'} />
          </HStack>
          <GText size="lg" className="font-semibold">{shop?.name ?? order.customer_first_name ?? 'No shop linked'}</GText>
          <GText className="text-muted-foreground">{units} {units === 1 ? 'unit' : 'units'} · ₹{Number(order.grand_total).toFixed(2)} · {shortDay(apiDay(order.created_at))}</GText>
        </Card>
      </Pressable>
    );
  };

  if (!showForm) {
    return (
      <Screen background={colors.surface}>
        <ShopsOrdersHeader current="Orders" action={{ icon: 'plus', label: 'New Order', onPress: () => { resetForm(); setShowForm(true); } }} />
        {orders.isLoading ? <LoadingBlock /> : null}
        {orders.isError ? <EmptyState icon="wifi-off" title="Could not load orders" message="Check your connection and try again." /> : null}
        {orders.data?.orders.length === 0 ? (
          <View style={{ backgroundColor: colors.peach, borderRadius: 24, padding: 32, gap: 16, alignItems: 'center' }}>
            <GText size="xl" className="text-center font-semibold">No orders yet</GText>
            <GText className="text-center text-muted-foreground">Create an order for a shop and follow its approval here.</GText>
            <AppButton label="Create first order" onPress={() => { resetForm(); setShowForm(true); }} />
          </View>
        ) : null}
        {orders.data?.orders.map((order) => <OrderCard key={order.id} order={order} />)}
      </Screen>
    );
  }

  return (
    <Screen title={editingOrderId ? 'Edit Order' : 'New Order'} subtitle={editingOrderId ? `Editing order #${editingOrderId}` : 'Fill order details and submit for approval.'}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40, gap: 12 }}>
        {errors.length > 0 ? (
          <Card style={{ backgroundColor: '#fee2e2', borderColor: colors.danger }}>
            {errors.map((e, i) => <Text key={i} style={{ color: colors.danger }}>{e}</Text>)}
          </Card>
        ) : null}

        <Card>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16, marginBottom: 8 }}>Customer</Text>
          <AppButton label="Search existing customer" onPress={() => setShowCustomerPicker(true)} variant="secondary" />
          <Field label="Customer name *" value={customerName} onChangeText={setCustomerName} placeholder="Full name" />
          {!customerName.trim() ? <Text style={{ color: colors.danger, fontSize: 12 }}>Required</Text> : null}
          <Field label="Customer email *" value={customerEmail} onChangeText={setCustomerEmail} autoCapitalize="none" keyboardType="email-address" placeholder="customer@example.com" />
          <Field label="Customer mobile" value={customerMobile} onChangeText={setCustomerMobile} keyboardType="phone-pad" placeholder="Optional" />
          <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13, marginTop: 12, marginBottom: 6 }}>Shop (optional)</Text>
          <Row>
            <AppButton label={selectedShop ? selectedShop.name : 'Select shop'} onPress={() => setShowShopPicker(true)} variant={selectedShop ? 'primary' : 'secondary'} />
            {selectedShop ? <AppButton label="Clear" onPress={() => setSelectedShopId(null)} variant="ghost" /> : null}
          </Row>
        </Card>

        <Card>
          <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 16, marginBottom: 8 }}>Products</Text>
          <AppButton label="+ Add product" onPress={() => setShowProductPicker(true)} variant="secondary" />
          {cart.length === 0 ? <Text style={{ color: colors.muted, marginTop: 4 }}>No products added yet</Text> : null}
          {cart.map((item) => (
            <View key={item.product_id} style={{ marginTop: spacing.md, padding: spacing.md, borderWidth: 1, borderColor: colors.line, borderRadius: 8 }}>
              <Row>
                <Text style={{ color: colors.ink, fontWeight: '700', flex: 1 }}>{item.name}</Text>
                <AppButton label="Remove" onPress={() => removeCartItem(item.product_id)} variant="ghost" />
              </Row>
              <Text style={{ color: colors.muted, fontSize: 12 }}>SKU: {item.sku}</Text>
              <Row style={{ marginTop: 4 }}>
                <Field label="Qty" value={String(item.qty)} onChangeText={(v) => updateCartItem(item.product_id, 'qty', v)} keyboardType="number-pad" style={{ minWidth: 80 }} />
                <Field label="Price" value={String(item.price)} onChangeText={(v) => updateCartItem(item.product_id, 'price', v)} keyboardType="decimal-pad" style={{ minWidth: 120 }} />
                <Text style={{ color: colors.ink, fontWeight: '800', alignSelf: 'flex-end', paddingBottom: 4 }}>₹{(item.qty * item.price).toFixed(2)}</Text>
              </Row>
            </View>
          ))}
          {cart.length > 0 ? (
            <View style={{ marginTop: spacing.md, paddingTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.line }}>
              <Row>
                <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '800' }}>Subtotal</Text>
                <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900' }}>₹{subTotal.toFixed(2)}</Text>
              </Row>
            </View>
          ) : null}
        </Card>

        <AppButton
          label={disableReason ? `Disabled: ${disableReason}` : editingOrderId ? 'Save changes' : 'Create order (pending approval)'}
          onPress={() => { setErrors([]); editingOrderId ? saveEdit.mutate() : create.mutate(); }}
          loading={create.isPending || saveEdit.isPending}
          disabled={!canSubmit}
        />
        {create.isSuccess ? <Text style={{ color: colors.success, fontWeight: '900', marginTop: 4 }}>Order created!</Text> : null}
        {saveEdit.isSuccess ? <Text style={{ color: colors.success, fontWeight: '900', marginTop: 4 }}>Order updated!</Text> : null}
        <AppButton label="Cancel" onPress={resetForm} variant="ghost" />
      </ScrollView>

      <Modal visible={showCustomerPicker} animationType="slide" transparent onRequestClose={() => setShowCustomerPicker(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '80%', paddingBottom: 32 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }}>Search Customer</Text>
              <Pressable onPress={() => setShowCustomerPicker(false)}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>Close</Text>
              </Pressable>
            </View>
            <TextInput
              style={{ margin: spacing.lg, minHeight: 42, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: spacing.md, backgroundColor: colors.canvas, color: colors.ink, fontSize: 15 }}
              placeholder="Type name, email, or mobile..."
              placeholderTextColor="#94a3b8"
              autoCapitalize="none"
              autoCorrect={false}
              value={customerQuery}
              onChangeText={setCustomerQuery}
            />
            {customerQuery.length < 2 ? (
              <View style={{ padding: spacing.xl, alignItems: 'center' }}>
                <Text style={{ color: colors.muted }}>Type at least 2 characters</Text>
              </View>
            ) : customerSearch.isLoading ? (
              <LoadingBlock />
            ) : customerSearch.data?.customers?.length === 0 ? (
              <View style={{ padding: spacing.xl, alignItems: 'center' }}>
                <Text style={{ color: colors.muted }}>No customers found</Text>
              </View>
            ) : (
              <FlatList
                data={customerSearch.data?.customers ?? []}
                keyExtractor={(item) => String(item.id)}
                keyboardShouldPersistTaps="handled"
                style={{ maxHeight: 400 }}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => { setCustomerName(item.name); setCustomerEmail(item.email); setCustomerMobile(item.mobile ?? ''); setShowCustomerPicker(false); }}
                    style={({ pressed }) => [{ paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.line, backgroundColor: pressed ? colors.canvas : colors.surface }]}
                  >
                    <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 15 }}>{item.name}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{item.email} · {item.mobile ?? ''}</Text>
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
      <PickerModal
        visible={showShopPicker}
        title="Select Shop"
        items={shopItems}
        searchPlaceholder="Search by name, mobile, or address..."
        emptyMessage="No shops found. Create one from the Shops tab."
        onSelect={(item) => { setSelectedShopId(Number(item.id)); setShowShopPicker(false); }}
        onClose={() => setShowShopPicker(false)}
      />
      <PickerModal
        visible={showProductPicker}
        title="Select Product"
        items={productItems}
        searchPlaceholder="Search by name or SKU..."
        emptyMessage="No products found."
        onSelect={(item) => { addToCart(Number(item.id)); setShowProductPicker(false); }}
        onClose={() => setShowProductPicker(false)}
      />
    </Screen>
  );
}

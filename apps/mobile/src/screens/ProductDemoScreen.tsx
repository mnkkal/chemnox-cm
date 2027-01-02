import { useEffect, useMemo, useState } from 'react';
import { useRoute } from '@react-navigation/native';
import { Modal, Pressable, FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiDay, dayKey, shortDay } from '../utils/dates';
import { api, apiRequest, pickImage, takePhoto } from '../api/client';
import { AppButton, Card, EmptyState, Field, LoadingBlock, Row, Screen } from '../components/ui';
import { PickerModal } from '../components/PickerModal';
import { colors, spacing } from '../theme/theme';

const OUTCOMES = ['successful', 'unsuccessful', 'partial'] as const;

export function ProductDemoScreen() {
  const qc = useQueryClient();
  const demos = useQuery({ queryKey: ['product-demos'], queryFn: () => apiRequest<{ demos: any[] }>('/product-demos') });
  const shops = useQuery({ queryKey: ['shops'], queryFn: api.shops });
  const products = useQuery({ queryKey: ['products'], queryFn: api.products });

  const [showCreate, setShowCreate] = useState(false);
  const [editingDemoId, setEditingDemoId] = useState<number | null>(null);
  const [farmerName, setFarmerName] = useState('');
  const [demoDate, setDemoDate] = useState(dayKey(new Date()));
  const [notes, setNotes] = useState('');
  const [outcome, setOutcome] = useState<string>('');
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [shopId, setShopId] = useState<number | null>(null);
  const [productId, setProductId] = useState<number | null>(null);
  const [shopModal, setShopModal] = useState(false);
  const [productModal, setProductModal] = useState(false);
  const [customerModal, setCustomerModal] = useState(false);
  const [customerQuery, setCustomerQuery] = useState('');
  const [farmerCustomerId, setFarmerCustomerId] = useState<number | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Opened from the catalogue: start a demo with that product chosen.
  const wanted = useRoute<any>().params?.product as { sku: string; name: string } | undefined;
  const wantedMatch = wanted ? products.data?.products.find((product) => product.sku === wanted.sku) : undefined;

  useEffect(() => { if (wanted) setShowCreate(true); }, [wanted]);
  useEffect(() => { if (wantedMatch) setProductId(wantedMatch.id); }, [wantedMatch?.id]);

  const customerSearch = useQuery({
    queryKey: ['customers', 'search', customerQuery],
    queryFn: () => api.customerSearch(customerQuery),
    enabled: customerQuery.length >= 2,
  });

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!farmerName.trim()) e.farmerName = 'Farmer name is required';
    if (!demoDate.trim()) e.demoDate = 'Demo date is required';
    if (demoDate.trim() && !/^\d{4}-\d{2}-\d{2}$/.test(demoDate.trim())) e.demoDate = 'Use YYYY-MM-DD format';
    if (!productId) e.product = 'Product is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const create = useMutation({
    mutationFn: () => {
      if (!validate()) throw new Error('Fix errors before submitting');
      return api.createProductDemo({
        product_id: productId ?? undefined,
        shop_id: shopId ?? undefined,
        farmer_name: farmerName,
        demo_date: demoDate,
        notes: notes || undefined,
        outcome: outcome || undefined,
        proof_image: proofImage ?? undefined,
      });
    },
    onSuccess: () => {
      resetForm();
      qc.invalidateQueries({ queryKey: ['product-demos'] });
    },
    onError: (err: Error) => setErrors((prev) => ({ ...prev, submit: err.message })),
  });

  const update = useMutation({
    mutationFn: () => {
      if (!editingDemoId) throw new Error('Demo not selected');
      if (!validate()) throw new Error('Fix errors before submitting');

      return api.updateTask(editingDemoId, {
        title: `Product Demo - ${farmerName}`,
        category: 'demo_activity',
        priority: 'medium',
        deadline: demoDate,
        description: JSON.stringify({
          product_id: productId,
          shop_id: shopId,
          farmer_name: farmerName,
          demo_date: demoDate,
          notes: notes || null,
          outcome: outcome || null,
        }),
      });
    },
    onSuccess: () => {
      resetForm();
      qc.invalidateQueries({ queryKey: ['product-demos'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
    },
    onError: (err: Error) => setErrors((prev) => ({ ...prev, submit: err.message })),
  });

  const resetForm = () => {
      setShowCreate(false); setEditingDemoId(null); setFarmerName(''); setNotes(''); setOutcome(''); setProofImage(null); setShopId(null); setProductId(null);
      setDemoDate(dayKey(new Date())); setErrors({});
      create.reset();
      update.reset();
  };

  const shopItems = useMemo(() => (shops.data?.shops ?? []).map((s) => ({ id: s.id, label: s.name ?? `Shop #${s.id}`, sublabel: `${s.mobile ?? ''} ${s.address ?? ''}`.trim() })), [shops.data?.shops]);
  const productItems = useMemo(() => (products.data?.products ?? []).map((p) => ({ id: p.id, label: p.name ?? `Product #${p.id}`, sublabel: `SKU: ${p.sku} - Rs. ${p.price ?? 0}` })), [products.data?.products]);

  const canSubmit = farmerName.trim().length > 0 && demoDate.trim().length > 0 && !!productId && !create.isPending && !update.isPending;
  const disableReason = !farmerName.trim() ? 'Enter farmer name'
    : !demoDate.trim() ? 'Enter demo date'
    : !productId ? 'Select product'
    : '';

  const parseDesc = (d: any) => {
    if (!d?.description) return null;
    if (typeof d.description === 'string') { try { return JSON.parse(d.description); } catch { return null; } }
    return d.description;
  };

  const startEdit = (demo: any) => {
    const info = parseDesc(demo) ?? {};
    setEditingDemoId(demo.id);
    setFarmerName(info.farmer_name ?? demo.farmer_name ?? '');
    setDemoDate(apiDay(info.demo_date ?? demo.demo_date) || dayKey(new Date()));
    setNotes(info.notes ?? demo.notes ?? '');
    setOutcome(info.outcome ?? demo.outcome ?? '');
    setShopId(info.shop_id ?? demo.shop_id ?? null);
    setProductId(info.product_id ?? demo.product_id ?? null);
    setProofImage(null);
    setErrors({});
    setShowCreate(true);
  };

  if (demos.isLoading) return <Screen edges={['left', 'right']} title="Product Demos"><LoadingBlock /></Screen>;

  return (
    <Screen edges={['left', 'right']} title="Product Demos" subtitle="Record and view product demo activities.">
      <PickerModal
        visible={shopModal}
        title="Select Shop"
        items={shopItems}
        searchPlaceholder="Search by shop name, mobile, or address..."
        emptyMessage="No shops found. Create or sync shops first."
        onSelect={(item) => { setShopId(item.id as number); setShopModal(false); }}
        onClose={() => setShopModal(false)}
      />
      <PickerModal
        visible={productModal}
        title="Select Product"
        items={productItems}
        searchPlaceholder="Search by product name or SKU..."
        emptyMessage="No products found. Sync products first."
        onSelect={(item) => { setProductId(item.id as number); setProductModal(false); }}
        onClose={() => setProductModal(false)}
      />

      <Modal visible={customerModal} animationType="slide" transparent onRequestClose={() => setCustomerModal(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: '80%', paddingBottom: 32 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, borderBottomWidth: 1, borderBottomColor: colors.line }}>
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '800' }}>Search Customer</Text>
              <Pressable onPress={() => setCustomerModal(false)}>
                <Text style={{ color: colors.primary, fontWeight: '700', fontSize: 15 }}>Close</Text>
              </Pressable>
            </View>
            <TextInput
              style={{ margin: spacing.lg, minHeight: 42, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: spacing.md, backgroundColor: colors.canvas, color: colors.ink, fontSize: 15 }}
              placeholder="Type name, email, or mobile..."
              placeholderTextColor="#94a3b8" autoCapitalize="none" autoCorrect={false}
              value={customerQuery} onChangeText={setCustomerQuery}
            />
            {customerQuery.length < 2 ? (
              <View style={{ padding: spacing.xl, alignItems: 'center' }}><Text style={{ color: colors.muted }}>Type at least 2 characters</Text></View>
            ) : customerSearch.isLoading ? (
              <LoadingBlock />
            ) : customerSearch.data?.customers?.length === 0 ? (
              <View style={{ padding: spacing.xl, alignItems: 'center' }}><Text style={{ color: colors.muted }}>No customers found</Text></View>
            ) : (
              <FlatList
                data={customerSearch.data?.customers ?? []}
                keyExtractor={(item) => String(item.id)}
                keyboardShouldPersistTaps="handled" style={{ maxHeight: 400 }}
                renderItem={({ item }) => (
                  <Pressable
                    onPress={() => { setFarmerName(item.name); setFarmerCustomerId(item.id); setCustomerModal(false); }}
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

      {showCreate ? (
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
          <Card>
            <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '900', marginBottom: 8 }}>{editingDemoId ? 'Edit Product Demo' : 'New Product Demo'}</Text>
            <AppButton label="Search existing customer" onPress={() => setCustomerModal(true)} variant="secondary" />
            <Field label="Farmer Name *" value={farmerName} onChangeText={(v) => { setFarmerName(v); setErrors((prev) => ({ ...prev, farmerName: '' })); }} placeholder="Required" error={errors.farmerName} />
            <Field label="Demo Date *" value={demoDate} onChangeText={(v) => { setDemoDate(v); setErrors((prev) => ({ ...prev, demoDate: '' })); }} placeholder="YYYY-MM-DD" error={errors.demoDate} />
            <Field label="Shop" value={shopItems.find((i) => i.id === shopId)?.label ?? ''} onPress={() => setShopModal(true)} placeholder="Tap to select (optional)" editable={false} />
            <Field label="Product *" value={productItems.find((i) => i.id === productId)?.label ?? ''} onPress={() => { setErrors((prev) => ({ ...prev, product: '' })); setProductModal(true); }} placeholder="Tap to select product" editable={false} error={errors.product} />
            {wanted && !productId && products.data && !wantedMatch ? <Text style={{ color: colors.muted, fontSize: 12 }}>{wanted.name} is not in this server's product list. Choose another product.</Text> : null}
            <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13, marginTop: 8, marginBottom: 4 }}>Outcome</Text>
            <Row>{OUTCOMES.map((o) => (<AppButton key={o} label={o} onPress={() => setOutcome(outcome === o ? '' : o)} variant={outcome === o ? 'primary' : 'ghost'} />))}</Row>
            <Field label="Notes" value={notes} onChangeText={setNotes} multiline placeholder="Observations, feedback..." />
            <Row>
              <AppButton label="Camera" onPress={async () => { const img = await takePhoto(); if (img) setProofImage(img); }} variant="secondary" />
              <AppButton label="Gallery" onPress={async () => { const img = await pickImage(); if (img) setProofImage(img); }} variant="secondary" />
            </Row>
            {proofImage ? <Text style={{ color: colors.success, fontSize: 12 }}>Image captured ✓</Text> : null}
            <AppButton
              label={disableReason ? `Disabled: ${disableReason}` : editingDemoId ? 'Save Demo' : 'Submit Demo'}
              onPress={() => editingDemoId ? update.mutate() : create.mutate()}
              loading={create.isPending || update.isPending}
              disabled={!canSubmit}
            />
            {errors.submit ? <Text style={{ color: colors.danger }}>{errors.submit}</Text> : null}
            <AppButton label="Cancel" onPress={resetForm} variant="ghost" />
          </Card>
        </ScrollView>
      ) : (
        <>
          <AppButton label="+ New Demo" onPress={() => { resetForm(); setShowCreate(true); }} />
          {demos.data?.demos?.length === 0 ? <EmptyState title="No demos yet" message="Record your first product demo activity." /> : null}
          {demos.data?.demos?.map((d: any) => {
            const info = parseDesc(d);
            const productIdForCard = info?.product_id ?? d.product_id;
            const outcomeForCard = info?.outcome ?? d.outcome;
            const notesForCard = info?.notes ?? d.notes;
            return (
              <Card key={d.id}>
                <Text style={{ color: colors.ink, fontWeight: '900' }}>{productIdForCard ? `Product #${productIdForCard}` : 'Product Demo'}</Text>
                {info?.shop_name ? <Text style={{ color: colors.muted }}>Shop: {info.shop_name}</Text> : null}
                {info?.farmer_name || d.farmer_name ? <Text style={{ color: colors.muted }}>Farmer: {info?.farmer_name ?? d.farmer_name}</Text> : null}
                {outcomeForCard ? <Text style={{ color: colors.warning }}>Outcome: {outcomeForCard}</Text> : null}
                {notesForCard ? <Text style={{ color: colors.muted }}>Notes: {notesForCard}</Text> : null}
                {d.demo_date ? <Text style={{ color: colors.muted, fontSize: 12 }}>{shortDay(apiDay(d.demo_date))}</Text> : null}
                {d.proof_image ? <Text style={{ color: colors.success, fontSize: 12 }}>✅ Proof submitted</Text> : null}
                <AppButton label="Edit Demo" onPress={() => startEdit(d)} variant="secondary" />
              </Card>
            );
          })}
        </>
      )}
    </Screen>
  );
}

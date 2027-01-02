import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { dayKey } from '../utils/dates';
import { api, pickImage, takePhoto } from '../api/client';
import { AppButton, Card, Field, Row, Screen } from './ui';
import { colors } from '../theme/theme';

function today() {
  return dayKey(new Date());
}

const EXPENSE_CATEGORIES = ['travel', 'food', 'fuel', 'stationery', 'misc'];

export function ExpenseForm({ onSaved, onCancel }: { onSaved: () => void; onCancel: () => void }) {
  const queryClient = useQueryClient();

  const [category, setCategory] = useState('travel');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [expenseDate, setExpenseDate] = useState(today());
  const [billImage, setBillImage] = useState<string | null>(null);

  const create = useMutation({
    mutationFn: () =>
      api.createExpense({
        category,
        amount: Number(amount),
        description: description || undefined,
        expense_date: expenseDate,
        bill_image: billImage ?? undefined,
      }),
    onSuccess: () => {
      setAmount('');
      setDescription('');
      setBillImage(null);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      onSaved();
    },
  });

  return (
    <Screen background={colors.surface} edges={['left', 'right']} title="Submit expense" subtitle="Travel, food, fuel and other field costs.">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
        <Card>
          <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13, marginBottom: 6 }}>Category</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {EXPENSE_CATEGORIES.map((cat) => (
              <AppButton
                key={cat}
                label={cat.charAt(0).toUpperCase() + cat.slice(1)}
                onPress={() => setCategory(cat)}
                variant={category === cat ? 'primary' : 'ghost'}
              />
            ))}
          </View>

          <Field label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
          <Field label="Date" value={expenseDate} onChangeText={setExpenseDate} placeholder="YYYY-MM-DD" />
          <Field label="Description" value={description} onChangeText={setDescription} multiline placeholder="What was this for?" />

          <View style={{ marginBottom: 12 }}>
            <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13, marginBottom: 6 }}>Bill / Proof image</Text>
            <Row>
              <AppButton label="Camera" onPress={async () => { const img = await takePhoto(); if (img) setBillImage(img); }} variant="secondary" />
              <AppButton label="Gallery" onPress={async () => { const img = await pickImage(); if (img) setBillImage(img); }} variant="secondary" />
            </Row>
            {billImage ? <Text style={{ color: colors.success, marginTop: 4 }}>Image attached ({billImage.length} bytes)</Text> : null}
          </View>

          <AppButton
            label="Submit expense"
            onPress={() => create.mutate()}
            loading={create.isPending}
            disabled={!category || !amount || !expenseDate}
          />
          {create.error ? <Text style={{ color: colors.danger }}>{create.error instanceof Error ? create.error.message : 'Submit failed'}</Text> : null}

          <AppButton label="Cancel" onPress={onCancel} variant="ghost" />
        </Card>
      </ScrollView>
    </Screen>
  );
}

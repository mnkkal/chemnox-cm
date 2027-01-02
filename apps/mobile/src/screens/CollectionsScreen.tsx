import { useEffect, useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { api } from '../api/client';
import { ExpenseForm } from '../components/ExpenseForm';
import { Box } from '../components/gluestack/box';
import { HStack } from '../components/gluestack/hstack';
import { Text } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import { PaymentForm } from '../components/PaymentForm';
import { AppButton, Badge, EmptyState, HeaderButton, Headline, LoadingBlock, Screen, Segmented } from '../components/ui';
import { colors } from '../theme/theme';
import type { Expense, PaymentRecord } from '../types';
import { apiDay, dayKey, shortDay } from '../utils/dates';

const VIEWS = [{ value: 'Payments', label: 'Payments' }, { value: 'Expenses', label: 'Expenses' }];
const MODES: Record<string, string> = { cash: 'Cash', upi: 'UPI', bank_transfer: 'Bank transfer' };
const EXPENSE_ICONS: Record<string, keyof typeof MaterialIcons.glyphMap> = {
  travel: 'directions-car',
  food: 'restaurant',
  fuel: 'local-gas-station',
  stationery: 'edit',
};

const rupees = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Payments and expenses share one screen; both routes open it on their own side. */
export function CollectionsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const [view, setView] = useState<string>(route.name);
  const [form, setForm] = useState<'payment' | 'expense' | null>(route.params?.create ? 'expense' : null);
  const [notice, setNotice] = useState('');
  const payments = useQuery({ queryKey: ['payments'], queryFn: api.payments });
  const expenses = useQuery({ queryKey: ['expenses'], queryFn: api.expenses });

  const openForm = (next: 'payment' | 'expense') => { setNotice(''); setForm(next); };

  useEffect(() => {
    navigation.setOptions({
      headerRight: form ? undefined : () => <HeaderButton icon="plus" label="Submit Expense" onPress={() => openForm('expense')} />,
    });
  }, [navigation, form]);

  if (form === 'payment') {
    return <PaymentForm onCancel={() => setForm(null)} onSaved={() => { setForm(null); setView('Payments'); setNotice('Payment recorded.'); }} />;
  }
  if (form === 'expense') {
    return <ExpenseForm onCancel={() => setForm(null)} onSaved={() => { setForm(null); setView('Expenses'); setNotice('Expense submitted for approval.'); }} />;
  }

  const today = dayKey(new Date());
  const collected = payments.data?.payments.filter((payment) => apiDay(payment.date) === today).reduce((sum, payment) => sum + Number(payment.amount), 0);
  const claimed = expenses.data?.expenses.filter((expense) => expense.status !== 'rejected').reduce((sum, expense) => sum + Number(expense.amount), 0);

  return (
    <Screen background={colors.surface} edges={['left', 'right']}>
      <Headline text="Collections &" mark="Expenses" />
      <HStack space="md" className="my-1 rounded-3xl bg-peach p-6">
        <Total label="Collected today" value={collected} />
        <Total label="Expenses claimed" value={claimed} />
      </HStack>
      <Segmented outlined options={VIEWS} value={view} onChange={(next) => { setNotice(''); setView(next); }} />
      {notice ? <Text className="text-success">{notice}</Text> : null}

      {view === 'Payments' ? (
        <>
          {payments.isLoading ? <LoadingBlock /> : null}
          {payments.isError ? <EmptyState icon="wifi-off" title="Could not load payments" message="You can still record a new payment." /> : null}
          {payments.data?.payments.length === 0 ? <EmptyState icon="credit-card" title="No payments yet" message="Payments you collect will show up here." /> : null}
          {payments.data?.payments.map((payment) => <PaymentRow key={payment.id} payment={payment} />)}
          <AppButton label="Record payment" onPress={() => openForm('payment')} />
        </>
      ) : (
        <>
          {expenses.isLoading ? <LoadingBlock /> : null}
          {expenses.isError ? <EmptyState icon="wifi-off" title="Could not load expenses" message="Check your connection and try again." /> : null}
          {expenses.data?.expenses.length === 0 ? <EmptyState icon="file-text" title="No expenses yet" message="Tap Submit Expense to claim one." /> : null}
          {expenses.data?.expenses.map((expense) => <ExpenseRow key={expense.id} expense={expense} />)}
        </>
      )}
    </Screen>
  );
}

function Total({ label, value }: { label: string; value?: number }) {
  return (
    <VStack space="xs" className="flex-1">
      <Text size="sm" className="text-muted-foreground">{label}</Text>
      <Text size="2xl" className="font-semibold">{value === undefined ? '–' : rupees(value)}</Text>
    </VStack>
  );
}

function PaymentRow({ payment }: { payment: PaymentRecord }) {
  return (
    <HStack space="md" className="items-center rounded-3xl border border-outline bg-card p-4">
      <VStack space="xs" className="flex-1">
        <Text className="font-semibold">{payment.shop_name ?? `Shop #${payment.shop_id}`}</Text>
        <Text size="sm" className="text-muted-foreground">{MODES[payment.mode] ?? payment.mode} · {shortDay(apiDay(payment.date))}</Text>
      </VStack>
      <VStack space="xs" className="items-end">
        <Text className="font-semibold">{rupees(Number(payment.amount))}</Text>
        <Badge label="Logged" tone="success" />
      </VStack>
    </HStack>
  );
}

function ExpenseRow({ expense }: { expense: Expense }) {
  const waiting = expense.status === 'pending';
  const note = [expense.description, shortDay(apiDay(expense.expense_date)), expense.bill_image ? 'Bill attached' : ''].filter(Boolean).join(' · ');

  return (
    <HStack space="md" className={`items-center rounded-3xl p-4 ${waiting ? 'bg-mint' : 'border border-outline bg-card'}`}>
      <Box className="w-6 items-center">
        <MaterialIcons name={EXPENSE_ICONS[expense.category] ?? 'receipt-long'} size={22} color={waiting ? colors.accent : colors.ink} />
      </Box>
      <VStack space="xs" className="flex-1">
        <Text className="font-semibold">{capital(expense.category)}</Text>
        <Text size="sm" className="text-muted-foreground">{note}</Text>
        {expense.rejection_reason ? <Text size="sm" className="text-destructive">Reason: {expense.rejection_reason}</Text> : null}
      </VStack>
      <VStack space="xs" className="items-end">
        <Text className="font-semibold">{rupees(Number(expense.amount))}</Text>
        <Badge label={capital(expense.status)} tone={expense.status === 'approved' ? 'success' : expense.status === 'rejected' ? 'danger' : 'warning'} />
      </VStack>
    </HStack>
  );
}

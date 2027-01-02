import { useState } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { Box } from '../components/gluestack/box';
import { HStack } from '../components/gluestack/hstack';
import { Pressable } from '../components/gluestack/pressable';
import { Text } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import { ActionCard, AppButton, Avatar, IconName, Pill, RoundButton, Tint, tints } from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/theme';
import type { Task } from '../types';
import { apiDay, apiTime, dayKey, shortDay, timeLabel } from '../utils/dates';

const ATTENDANCE: Record<string, { title: string; note: string; action: string }> = {
  not_started: { title: 'Ready to start your day?', note: 'Your attendance has not started yet.', action: 'Start attendance' },
  active: { title: 'Your day is running', note: 'Your attendance is running.', action: 'Open attendance' },
  paused: { title: "You're on a break", note: "You're on a break right now.", action: 'Open attendance' },
  completed: { title: 'Day completed, well done!', note: 'Your attendance is complete for today.', action: 'View attendance' },
};

const FILTERS = [
  { value: 'today', label: 'Today' },
  { value: 'all', label: 'All open' },
  { value: 'shop_visit', label: 'Shop visits' },
  { value: 'demo_activity', label: 'Demos' },
  { value: 'payment_followup', label: 'Payments' },
];
const CARD_TINTS = ['bg-mint', 'bg-sky', 'bg-peach'];

const QUICK_ACTIONS: { label: string; route: string; icon: IconName }[] = [
  { label: 'New shop', route: 'Shops', icon: 'map-pin' },
  { label: 'New order', route: 'Orders', icon: 'shopping-bag' },
  { label: 'New payment', route: 'Payments', icon: 'dollar-sign' },
  { label: 'New expense', route: 'Expenses', icon: 'credit-card' },
  { label: 'Product demo', route: 'ProductDemo', icon: 'target' },
  { label: 'Products', route: 'Products', icon: 'package' },
];

function StatCard({ label, value, icon, tint, onPress }: { label: string; value?: number; icon: IconName; tint: Tint; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label}: ${value ?? 'not loaded'}`} className={`min-w-24 flex-1 gap-4 rounded-3xl p-4 active:opacity-80 ${tints[tint]}`}>
      <HStack className="items-center justify-between">
        <Feather name={icon} size={20} color={colors.ink} />
      </HStack>
      <Box>
        <Text size="3xl" bold>{value ?? '–'}</Text>
        <Text size="sm" className="text-foreground/70">{label}</Text>
      </Box>
    </Pressable>
  );
}

function TaskPreview({ task, tint, onPress }: { task: Task; tint: string; onPress: () => void }) {
  const day = apiDay(task.deadline);
  const time = apiTime(task.deadline);
  // Demo tasks keep their details as JSON, which is not meant for reading.
  const note = task.description?.trim().startsWith('{') ? '' : task.description;

  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={task.title} className={`gap-6 rounded-4xl p-6 active:opacity-80 ${tint}`}>
      <HStack space="sm" className="flex-wrap">
        <Pill icon="calendar" label={day ? shortDay(day) : 'No date'} />
        {time ? <Pill icon="clock" label={timeLabel(time)} /> : null}
        {task.priority === 'high' ? <Pill icon="flag" label="High" /> : null}
      </HStack>
      <VStack space="sm">
        <Text size="3xl" className="leading-tight" numberOfLines={3}>{task.title}</Text>
        {note ? <Text className="text-muted-foreground" numberOfLines={2}>{note}</Text> : null}
      </VStack>
    </Pressable>
  );
}

export function DashboardScreen() {
  const navigation = useNavigation<any>();
  const [filter, setFilter] = useState('today');
  const user = useAuthStore((state) => state.user);
  const attendance = useQuery({ queryKey: ['attendance'], queryFn: api.attendanceStatus });
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const shops = useQuery({ queryKey: ['shops'], queryFn: api.shops });
  const orders = useQuery({ queryKey: ['orders'], queryFn: api.orders });

  const today = dayKey(new Date());
  const allTasks = tasks.data?.tasks;
  const open = [...(allTasks ?? [])]
    .filter((task) => task.status !== 'completed')
    .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  // Overdue work still needs doing today.
  const dueNow = open.filter((task) => task.deadline && apiDay(task.deadline) <= today);
  const doneToday = (allTasks ?? []).filter((task) => task.status === 'completed' && apiDay(task.deadline) === today).length;
  const goals = dueNow.length + doneToday;
  const percent = goals ? Math.round((doneToday / goals) * 100) : 0;
  const shown = filter === 'today' ? dueNow : filter === 'all' ? open : open.filter((task) => task.category === filter);
  const demos = allTasks?.filter((task) => task.category === 'demo_activity').length;
  const day = attendance.data ? ATTENDANCE[attendance.data.status] ?? ATTENDANCE.not_started : null;
  const name = user?.name ?? 'Team';

  const headline = !allTasks ? { before: "Let's organize your", mark: '…', after: 'today!' }
    : dueNow.length ? { before: "Let's organize your", mark: `${dueNow.length} ${dueNow.length === 1 ? 'task' : 'tasks'}`, after: 'today!' }
      : open.length ? { before: 'Nothing due today,', mark: `${open.length} open`, after: 'for later' }
        : { before: "Great work, you're", mark: 'all done', after: 'today!' };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.surface }} edges={['top', 'left', 'right']}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <VStack space="2xl" className="pb-36 pt-4">
          <HStack space="md" className="items-center px-5">
            <Avatar name={name} />
            <Box className="flex-1">
              <Text className="text-muted-foreground">Welcome 👋</Text>
              <Text size="xl" className="font-medium" numberOfLines={1}>{name}</Text>
            </Box>
            <RoundButton icon="maximize" label="Scan GTIN" onPress={() => navigation.navigate('Scanner')} />
          </HStack>

          <Box className="gap-1.5 px-5" accessible accessibilityRole="header" accessibilityLabel={`${headline.before} ${headline.mark} ${headline.after}`}>
            <Text size="3xl" className="font-medium">{headline.before}</Text>
            <HStack space="sm" className="items-center">
              <Box className="rounded-2xl bg-highlight px-3 py-1">
                <Text size="3xl" className="font-medium text-primary-foreground">{headline.mark}</Text>
              </Box>
              <Text size="3xl" className="font-medium">{headline.after}</Text>
            </HStack>
          </Box>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 10 }}>
            {FILTERS.map((item) => {
              const active = item.value === filter;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setFilter(item.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  className={`min-h-14 justify-center rounded-full px-6 ${active ? 'bg-primary' : 'bg-muted'}`}
                >
                  <Text className={active ? 'text-primary-foreground' : 'text-foreground'}>{item.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <VStack space="lg" className="px-5">
            {filter === 'today' ? (
              <Box className="gap-7 overflow-hidden rounded-4xl bg-peach p-6">
                <Box className="absolute -right-14 -top-8 h-44 w-44 rounded-full bg-card/30" />
                <Box className="absolute -right-16 top-28 h-32 w-32 rounded-full bg-card/30" />
                <HStack space="sm" className="flex-wrap">
                  <Pill icon="calendar" label={shortDay(today)} />
                  <Pill icon="clock" label={attendance.data?.total_hours ? `${attendance.data.total_hours}h` : '0h'} />
                </HStack>
                <VStack space="md">
                  <Text size="4xl" className="leading-tight">
                    {goals ? `You're ${percent}% to your daily goals` : day?.title ?? (attendance.isError ? 'Could not load attendance' : 'Checking your day…')}
                  </Text>
                  <Text className="text-muted-foreground">
                    {goals ? `${doneToday} of ${goals} tasks done. ` : ''}{day?.note ?? ''}
                  </Text>
                </VStack>
                <HStack>
                  <AppButton label={day?.action ?? 'Open attendance'} onPress={() => navigation.navigate('Attendance')} />
                </HStack>
              </Box>
            ) : null}

            <HStack space="md">
              <ActionCard icon="receipt-long" tint={colors.accent} title="Log Expense" note="Travel, food, fuel" onPress={() => navigation.navigate('Expenses', { create: true })} />
              <ActionCard icon="logout" title="End Shift" note="Close attendance" onPress={() => navigation.navigate('Attendance')} />
            </HStack>

            {shown.map((task, index) => (
              <TaskPreview key={task.id} task={task} tint={CARD_TINTS[index % CARD_TINTS.length]} onPress={() => navigation.navigate('Tasks')} />
            ))}
            {allTasks && filter !== 'today' && shown.length === 0 ? (
              <Box className="items-center gap-2 rounded-4xl bg-muted p-10">
                <Text size="lg" className="font-medium">Nothing here yet</Text>
                <Text size="sm" className="text-center text-muted-foreground">Open tasks of this kind will show up here.</Text>
              </Box>
            ) : null}

            <HStack space="md" className="flex-wrap">
              <StatCard tint="mint" icon="map-pin" label="Active shops" value={shops.data?.shops.length} onPress={() => navigation.navigate('Shops')} />
              <StatCard tint="sky" icon="shopping-bag" label="Orders" value={orders.data?.orders.length} onPress={() => navigation.navigate('Orders')} />
              <StatCard tint="peach" icon="target" label="Demos" value={demos} onPress={() => navigation.navigate('ProductDemo')} />
            </HStack>

            <Box className="gap-3 rounded-4xl bg-muted p-6">
              <Text size="xl" className="font-medium">Quick actions</Text>
              <HStack className="flex-wrap">
                {QUICK_ACTIONS.map((action) => (
                  <Pressable key={action.route} onPress={() => navigation.navigate(action.route)} accessibilityRole="button" className="w-1/3 items-center gap-2 rounded-2xl py-3 active:bg-accent">
                    <Box className="h-14 w-14 items-center justify-center rounded-full bg-card">
                      <Feather name={action.icon} size={20} color={colors.ink} />
                    </Box>
                    <Text size="xs" className="text-center">{action.label}</Text>
                  </Pressable>
                ))}
              </HStack>
            </Box>
          </VStack>
        </VStack>
      </ScrollView>
    </SafeAreaView>
  );
}

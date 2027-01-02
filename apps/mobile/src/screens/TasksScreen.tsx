import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, pickImage, takePhoto } from '../api/client';
import { Box } from '../components/gluestack/box';
import { HStack } from '../components/gluestack/hstack';
import { Pressable } from '../components/gluestack/pressable';
import { Text as GText } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import { AppButton, Badge, Card, Chips, EmptyState, Field, LoadingBlock, Pill, RoundButton, Row, Screen, Segmented } from '../components/ui';
import { colors, spacing } from '../theme/theme';
import type { AttendanceStatus, Task } from '../types';
import { apiDay, apiTime, clock, dayKey, daysOfMonth, hourLabel, monthLabel, shiftMonth, shortDay, timeLabel, weekday } from '../utils/dates';

const STATUS_LABELS: Record<string, string> = { pending: 'Pending', in_progress: 'In Progress', completed: 'Completed' };

function toneForStatus(status: string) {
  if (status === 'completed') return 'success' as const;
  if (status === 'in_progress') return 'warning' as const;
  return 'neutral' as const;
}

function parseTaskDescription(description?: string | null) {
  if (!description) return { text: '', details: null as Record<string, any> | null };

  try {
    const parsed = JSON.parse(description);
    if (parsed && typeof parsed === 'object') return { text: '', details: parsed };
  } catch {
    // Plain text task description.
  }

  return { text: description, details: null };
}

const CATEGORIES = [
  { value: 'general', label: 'General' },
  { value: 'shop_visit', label: 'Shop visit' },
  { value: 'demo_activity', label: 'Demo' },
  { value: 'payment_followup', label: 'Payment follow-up' },
];
const PRIORITIES = [{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }];
const FILTERS = [{ value: 'all', label: 'All' }, ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label }))];

function joinDeadline(day: string, time: string) {
  if (!day.trim()) return undefined;
  return time.trim() ? `${day.trim()} ${time.trim()}` : day.trim();
}

function labelFor(options: { value: string; label: string }[], value: string) {
  return options.find((option) => option.value === value)?.label ?? value.replace(/_/g, ' ');
}

const DAY_GAP = 8;
const EDGE = 20;

/** The days of a month in a scrolling row, with a dot on days that have open tasks. */
function DayStrip({ selected, busyDays, onSelect }: { selected: Date; busyDays: Set<string>; onSelect: (date: Date) => void }) {
  const scroller = useRef<ScrollView>(null);
  const [width, setWidth] = useState(0);
  const selectedKey = dayKey(selected);
  const today = dayKey(new Date());
  // Five days fit across the screen.
  const dayWidth = Math.max(56, (width - EDGE * 2 - DAY_GAP * 4) / 5);
  const month = selectedKey.slice(0, 7);

  // Centre the chosen day when the month opens; later taps leave the row where it is.
  useEffect(() => {
    if (!width) return;
    const offset = (selected.getDate() - 1) * (dayWidth + DAY_GAP) - (width - dayWidth) / 2 + EDGE;
    scroller.current?.scrollTo({ x: Math.max(0, offset), animated: false });
  }, [month, width]);

  return (
    <VStack space="xl">
      <HStack className="items-center justify-center gap-4">
        <Pressable onPress={() => onSelect(shiftMonth(selected, -1))} accessibilityRole="button" accessibilityLabel="Previous month" className="h-11 w-11 items-center justify-center rounded-full bg-card active:bg-accent">
          <Feather name="chevron-left" size={18} color={colors.ink} />
        </Pressable>
        <GText size="lg" className="min-w-40 text-center font-semibold">{monthLabel(selected)}</GText>
        <Pressable onPress={() => onSelect(shiftMonth(selected, 1))} accessibilityRole="button" accessibilityLabel="Next month" className="h-11 w-11 items-center justify-center rounded-full bg-card active:bg-accent">
          <Feather name="chevron-right" size={18} color={colors.ink} />
        </Pressable>
      </HStack>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        style={{ marginHorizontal: -EDGE }}
        contentContainerStyle={{ paddingHorizontal: EDGE, gap: DAY_GAP }}
      >
        {daysOfMonth(selected).map((date) => {
          const key = dayKey(date);
          const active = key === selectedKey;
          const busy = busyDays.has(key);
          return (
            <Pressable
              key={key}
              onPress={() => onSelect(date)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={`${weekday(date)} ${shortDay(key)}${busy ? ', has tasks' : ''}`}
              style={{ width: dayWidth }}
              className={`items-center gap-1 rounded-2xl border py-3 ${active ? 'border-highlight bg-highlight' : key === today ? 'border-foreground/40 bg-card' : 'border-card bg-card'}`}
            >
              <GText size="sm" className={active ? 'text-primary-foreground' : 'text-muted-foreground'}>{weekday(date)}</GText>
              <GText size="lg" className={`font-semibold ${active ? 'text-primary-foreground' : 'text-foreground'}`}>{String(date.getDate()).padStart(2, '0')}</GText>
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: !busy ? 'transparent' : active ? '#fff' : colors.accent }} />
            </Pressable>
          );
        })}
      </ScrollView>
    </VStack>
  );
}

/** The chosen day in time order. Tasks without a time come first. */
function Schedule({ tasks, day, attendance, onAdd, onUpdated }: {
  tasks: Task[];
  day: string;
  attendance?: AttendanceStatus;
  onAdd: () => void;
  onUpdated: () => void;
}) {
  const navigation = useNavigation<any>();
  const [openId, setOpenId] = useState<number | null>(null);
  const minutes = (task: Task) => {
    const time = apiTime(task.deadline);
    return time ? time.hour * 60 + time.minute : -1;
  };
  const stops = [...tasks].sort((a, b) => minutes(a) - minutes(b));
  const today = day === dayKey(new Date());
  const canClose = today && (attendance?.status === 'active' || attendance?.status === 'paused');

  return (
    <VStack space="lg">
      <HStack className="items-center justify-between">
        <GText size="xl" className="font-semibold">Beat Schedule</GText>
        <GText size="sm" className="overflow-hidden rounded-full bg-muted px-4 py-1.5 text-muted-foreground">
          {stops.length} {stops.length === 1 ? 'stop' : 'stops'}{today ? ' today' : ''}
        </GText>
      </HStack>
      {stops.map((task, index) => {
        const time = apiTime(task.deadline);
        const label = time ? hourLabel(time.hour) : 'Any time';
        const previous = index ? apiTime(stops[index - 1].deadline) : undefined;
        const repeated = index > 0 && (time ? previous?.hour === time.hour : !previous);
        const done = task.status === 'completed';
        return (
          <HStack key={task.id} space="sm">
            <GText size="sm" className="w-16 pt-4 text-muted-foreground">{repeated ? '' : label}</GText>
            <VStack space="sm" className="flex-1">
              <Pressable
                onPress={() => setOpenId(openId === task.id ? null : task.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: openId === task.id }}
                className={`flex-row items-center gap-2 rounded-2xl p-4 active:opacity-80 ${task.category === 'payment_followup' ? 'bg-peach' : 'bg-muted'}`}
              >
                <VStack space="xs" className="flex-1">
                  <GText className={`font-semibold ${done ? 'line-through' : ''}`}>{task.title}</GText>
                  <GText size="sm" className="text-muted-foreground">{labelFor(CATEGORIES, task.category || 'general')}</GText>
                </VStack>
                <VStack space="xs" className="items-end">
                  {task.status !== 'pending' ? <Badge label={STATUS_LABELS[task.status] ?? task.status} tone={toneForStatus(task.status)} /> : null}
                  {time ? <GText size="sm" className="text-muted-foreground">{timeLabel(time)}</GText> : null}
                </VStack>
              </Pressable>
              {openId === task.id ? <TaskCard task={task} onUpdated={onUpdated} /> : null}
            </VStack>
          </HStack>
        );
      })}
      {canClose ? (
        <HStack space="sm">
          <GText size="sm" className="w-16 pt-4 text-muted-foreground">Day end</GText>
          <Pressable onPress={() => navigation.navigate('Attendance')} accessibilityRole="button" className="flex-1 gap-1 rounded-2xl bg-muted p-4 active:opacity-80">
            <GText className="font-semibold">Close Shift Attendance</GText>
            <GText size="sm" className="text-muted-foreground">Log hours and end your day</GText>
          </Pressable>
        </HStack>
      ) : null}
      {stops.length === 0 ? (
        <VStack space="md" className="items-center py-8">
          <GText size="lg" className="font-semibold">Nothing planned</GText>
          <GText className="text-center text-muted-foreground">No tasks are due on {shortDay(day)}.</GText>
          <AppButton label="Add a task" variant="secondary" onPress={onAdd} />
        </VStack>
      ) : null}
    </VStack>
  );
}

/** Hours logged today, above the full task list. */
function ShiftCard({ attendance }: { attendance?: AttendanceStatus }) {
  const navigation = useNavigation<any>();
  const total = Math.max(0, Math.round(Number(attendance?.total_hours ?? 0) * 60) || 0);
  const started = !!attendance?.has_started;
  const state = !attendance ? 'Attendance could not be loaded.'
    : attendance.status === 'paused' ? "You're on a break."
      : attendance.status === 'completed' ? 'Your day is complete.'
        : started ? 'Your day is running.' : 'Your day has not started yet.';

  return (
    <VStack space="md">
      <HStack className="items-center justify-between">
        <GText size="xl" className="font-semibold">Shift Activity</GText>
        <Badge label={`${Math.floor(total / 60)}h ${total % 60}m logged`} tone={started ? 'success' : 'neutral'} />
      </HStack>
      <Pressable onPress={() => navigation.navigate('Attendance')} accessibilityRole="button" className="flex-row items-center gap-3 rounded-2xl bg-muted p-5 active:opacity-80">
        <VStack className="flex-1">
          <GText className="font-semibold">Attendance</GText>
          <GText size="sm" className="text-muted-foreground">{state}</GText>
        </VStack>
        <Feather name="chevron-right" size={20} color={colors.muted} />
      </Pressable>
    </VStack>
  );
}

function TaskCard({ task, onUpdated }: { task: Task; onUpdated: () => void }) {
  const queryClient = useQueryClient();
  const parsedDescription = parseTaskDescription(task.description);
  const details = parsedDescription.details;
  const categoryLabel = task.category?.trim() || 'general';
  const [proofNotes, setProofNotes] = useState(task.proof_notes ?? '');
  const [proofImage, setProofImage] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [prevExpanded, setPrevExpanded] = useState(false);
  const [editTitle, setEditTitle] = useState(task.title);
  const [editDesc, setEditDesc] = useState(parsedDescription.text || details?.notes || '');

  const [editPriority, setEditPriority] = useState(task.priority ?? 'medium');
  const dueTime = apiTime(task.deadline);
  const [editDeadline, setEditDeadline] = useState(apiDay(task.deadline));
  const [editTime, setEditTime] = useState(dueTime ? clock(dueTime) : '');
  const [editCategory, setEditCategory] = useState(categoryLabel);

  const update = useMutation({
    mutationFn: (status: string) =>
      api.updateTaskStatus(task.id, {
        status,
        proof_notes: proofNotes || undefined,
        proof_image: proofImage ?? undefined,
      }),
    onSuccess: () => { setProofImage(null); queryClient.invalidateQueries({ queryKey: ['tasks'] }); onUpdated(); },
  });

  const saveTask = useMutation({
    mutationFn: () => api.updateTask(task.id, {
      title: editTitle.trim(),
      description: details ? JSON.stringify({ ...details, notes: editDesc || null }) : editDesc || undefined,
      category: editCategory,
      priority: editPriority,
      deadline: joinDeadline(editDeadline, editTime),
    }),
    onSuccess: () => {
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onUpdated();
    },
  });

  const isCompleted = task.status === 'completed';

  return (
    <Card style={{ borderWidth: 1, borderColor: colors.outline }}>
      <Row>
        <Badge label={STATUS_LABELS[task.status] ?? task.status} tone={toneForStatus(task.status)} />
        <Badge label={labelFor(PRIORITIES, task.priority ?? 'medium')} tone={task.priority === 'high' ? 'danger' : 'neutral'} />
        <Badge label={labelFor(CATEGORIES, categoryLabel)} tone="neutral" />
      </Row>
      {editing ? (
        <View style={{ gap: spacing.sm }}>
          <Field label="Title *" value={editTitle} onChangeText={setEditTitle} placeholder="Task title" />
          <Field label={details ? 'Notes' : 'Description'} value={editDesc} onChangeText={setEditDesc} placeholder="Task details..." multiline />
          {details?.farmer_name ? <Text style={{ color: colors.muted }}>Farmer: {details.farmer_name}</Text> : null}
          {details?.product_id ? <Text style={{ color: colors.muted }}>Product #{details.product_id}</Text> : null}
          {details?.shop_id ? <Text style={{ color: colors.muted }}>Shop #{details.shop_id}</Text> : null}
          {details?.outcome ? <Text style={{ color: colors.warning }}>Outcome: {details.outcome}</Text> : null}
          <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13 }}>Category</Text>
          <Chips options={CATEGORIES} value={editCategory} onChange={setEditCategory} />
          <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13 }}>Priority</Text>
          <Chips options={PRIORITIES} value={editPriority} onChange={setEditPriority} />
          <Field label="Deadline (YYYY-MM-DD)" value={editDeadline} onChangeText={setEditDeadline} placeholder="Optional" />
<Field label="Time (24-hour, HH:MM)" value={editTime} onChangeText={setEditTime} placeholder="Optional, e.g. 14:30" keyboardType="numbers-and-punctuation" />
          <Row>
            <AppButton label="Save task" onPress={() => saveTask.mutate()} loading={saveTask.isPending} disabled={!editTitle.trim()} />
            <AppButton label="Cancel" onPress={() => { setEditing(false); setExpanded(prevExpanded); }} variant="ghost" />
          </Row>
          {saveTask.error ? <Text style={{ color: colors.danger }}>{saveTask.error instanceof Error ? saveTask.error.message : 'Save failed'}</Text> : null}
        </View>
      ) : (
        <>
          <Text style={{ color: colors.ink, fontSize: 17, fontWeight: '900' }}>{task.title}</Text>
          {expanded && parsedDescription.text ? <Text style={{ color: colors.muted }}>{parsedDescription.text}</Text> : null}
          {expanded && details?.farmer_name ? <Text style={{ color: colors.muted }}>Farmer: {details.farmer_name}</Text> : null}
          {expanded && details?.outcome ? <Text style={{ color: colors.warning }}>Outcome: {details.outcome}</Text> : null}
          {task.deadline ? <Row><Pill icon="calendar" label={`Due ${shortDay(apiDay(task.deadline))}${dueTime ? `, ${timeLabel(dueTime)}` : ''}`} /></Row> : null}
        </>
      )}
      {task.proof_image ? <Text style={{ color: colors.success }}>✅ Proof submitted</Text> : null}
      {task.assigned_by ? <Text style={{ color: colors.muted, fontSize: 12 }}>By: {task.assigned_by}</Text> : null}

      {expanded && !isCompleted && !editing ? (
        <View style={{ marginTop: spacing.sm }}>
          <Field label="Proof notes" value={proofNotes} onChangeText={setProofNotes} placeholder="Completion notes..." multiline />
          <Row>
            <AppButton label="Camera" onPress={async () => { const img = await takePhoto(); if (img) setProofImage(img); }} variant="secondary" />
            <AppButton label="Gallery" onPress={async () => { const img = await pickImage(); if (img) setProofImage(img); }} variant="secondary" />
          </Row>
          {proofImage ? <Text style={{ color: colors.success, fontSize: 12 }}>Image ready</Text> : null}
          <Row>
            <AppButton label="Start" onPress={() => update.mutate('in_progress')} variant="secondary" loading={update.isPending} disabled={task.status === 'in_progress' || task.status === 'completed'} />
            <AppButton label="Complete" onPress={() => update.mutate('completed')} loading={update.isPending} disabled={task.status === 'completed'} />
          </Row>
          {update.error ? <Text style={{ color: colors.danger }}>{update.error instanceof Error ? update.error.message : 'Update failed'}</Text> : null}
        </View>
      ) : null}
      {!editing ? (
        <Row>
          <AppButton label="Edit" onPress={() => { setPrevExpanded(expanded); setEditing(true); setExpanded(true); }} variant="secondary" />
          <AppButton label={expanded ? 'Collapse' : 'Details'} onPress={() => setExpanded(!expanded)} variant="ghost" />
        </Row>
      ) : null}
    </Card>
  );
}

export function TasksScreen() {
  const queryClient = useQueryClient();
  const tasks = useQuery({ queryKey: ['tasks'], queryFn: api.tasks });
  const navigation = useNavigation<any>();
  const attendance = useQuery({ queryKey: ['attendance'], queryFn: api.attendanceStatus });
  const [view, setView] = useState('calendar');
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [filter, setFilter] = useState<string>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState('general');
  const [newPriority, setNewPriority] = useState('medium');
  const [newDeadline, setNewDeadline] = useState('');
  const [newTime, setNewTime] = useState('');

  const create = useMutation({
    mutationFn: () => api.createTask({ title: newTitle, description: newDesc || undefined, category: newCategory, priority: newPriority, deadline: joinDeadline(newDeadline, newTime) }),
    onSuccess: () => { setNewTitle(''); setNewDesc(''); setNewDeadline(''); setNewTime(''); setShowCreate(false); queryClient.invalidateQueries({ queryKey: ['tasks'] }); },
  });

  const filtered = tasks.data?.tasks.filter((t) => filter === 'all' || t.status === filter || t.category === filter) ?? [];

  const selectedKey = dayKey(selectedDay);
  const allTasks = tasks.data?.tasks ?? [];
  const dueThatDay = allTasks.filter((t) => apiDay(t.deadline) === selectedKey);
  const undated = allTasks.filter((t) => !t.deadline && t.status !== 'completed').length;
  const busyDays = new Set(allTasks.filter((t) => t.deadline && t.status !== 'completed').map((t) => apiDay(t.deadline)));

  const openCreate = (deadline: string) => { setNewDeadline(deadline); setShowCreate(true); };

  if (showCreate) {
    return (
      <Screen title="New Task" subtitle="Create a new task for yourself" edges={['top', 'left', 'right']}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
          <Card>
            <Field label="Title *" value={newTitle} onChangeText={setNewTitle} placeholder="Task title" />
            <Field label="Description" value={newDesc} onChangeText={setNewDesc} multiline placeholder="Task details..." />
            <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13, marginTop: 8, marginBottom: 4 }}>Category</Text>
            <Chips options={CATEGORIES} value={newCategory} onChange={setNewCategory} />
            <Text style={{ color: colors.ink, fontWeight: '700', fontSize: 13, marginTop: 8, marginBottom: 4 }}>Priority</Text>
            <Chips options={PRIORITIES} value={newPriority} onChange={setNewPriority} />
            <Field label="Deadline (YYYY-MM-DD)" value={newDeadline} onChangeText={setNewDeadline} placeholder="Optional" />
<Field label="Time (24-hour, HH:MM)" value={newTime} onChangeText={setNewTime} placeholder="Optional, e.g. 14:30" keyboardType="numbers-and-punctuation" />
            <AppButton label="Create task" onPress={() => create.mutate()} loading={create.isPending} disabled={!newTitle.trim()} />
            {create.error ? <Text style={{ color: colors.danger }}>{create.error instanceof Error ? create.error.message : 'Create failed'}</Text> : null}
            <AppButton label="Back" onPress={() => setShowCreate(false)} variant="ghost" />
          </Card>
        </ScrollView>
      </Screen>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }} edges={['top', 'left', 'right']}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        <VStack space="xl" className="px-5 pb-6 pt-4">
          <HStack space="sm" className="items-center">
            <Box className="flex-1 items-start"><RoundButton icon="arrow-left" label="Back to Home" onPress={() => navigation.navigate('Home')} /></Box>
            <RoundButton icon="refresh-cw" label="Refresh" onPress={() => { tasks.refetch(); attendance.refetch(); }} />
            <RoundButton icon="plus" label="New task" onPress={() => openCreate(view === 'calendar' ? selectedKey : '')} />
          </HStack>
          <Segmented options={[{ value: 'calendar', label: 'Calendar' }, { value: 'activity', label: 'Activity' }]} value={view} onChange={setView} />
          {view === 'calendar' ? <DayStrip selected={selectedDay} busyDays={busyDays} onSelect={setSelectedDay} /> : null}
        </VStack>
        <VStack space="lg" className="flex-1 rounded-t-4xl bg-card px-5 pb-36 pt-6">
          {view === 'activity' ? <ShiftCard attendance={attendance.data} /> : null}
          {tasks.isLoading ? <LoadingBlock /> : null}
          {tasks.isError ? <EmptyState icon="wifi-off" title="Could not load tasks" message="Check your connection, then tap the refresh button." /> : null}
          {tasks.data && view === 'calendar' ? <Schedule key={selectedKey} tasks={dueThatDay} day={selectedKey} attendance={attendance.data} onAdd={() => openCreate(selectedKey)} onUpdated={() => tasks.refetch()} /> : null}
          {view === 'calendar' && undated ? <GText size="sm" className="text-center text-muted-foreground">{undated} open {undated === 1 ? 'task has' : 'tasks have'} no due date. See Activity.</GText> : null}
          {tasks.data && view === 'activity' ? (
            <>
              <GText size="xl" className="pt-2 font-semibold">All tasks</GText>
              <Chips options={FILTERS} value={filter} onChange={setFilter} />
              {filtered.length === 0 ? <EmptyState title={filter === 'all' ? 'No tasks assigned' : `No ${(STATUS_LABELS[filter] ?? filter).toLowerCase()} tasks`} message="Tap + to create a task." /> : null}
              {filtered.map((task) => <TaskCard key={task.id} task={task} onUpdated={() => tasks.refetch()} />)}
            </>
          ) : null}
        </VStack>
      </ScrollView>
    </SafeAreaView>
  );
}

import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { apiDay } from '../utils/dates';
import { api } from '../api/client';
import { AppButton, Badge, Card, EmptyState, LoadingBlock, Pill, Row, Screen } from '../components/ui';
import { colors, spacing } from '../theme/theme';

export function AttendanceScreen() {
  const qc = useQueryClient();
  const status = useQuery({ queryKey: ['attendance', 'status'], queryFn: api.attendanceStatus, refetchInterval: 30000 });
  const history = useQuery({ queryKey: ['attendance', 'history'], queryFn: api.attendanceHistory });

  const [error, setError] = useState<string | null>(null);

  const getLocation = async () => {
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (!granted) { setError('Location permission required'); return null; }
    const loc = await Location.getCurrentPositionAsync({});
    return { latitude: loc.coords.latitude, longitude: loc.coords.longitude, accuracy: loc.coords.accuracy ?? undefined };
  };

  const start = useMutation({
    mutationFn: async () => { const loc = await getLocation(); if (!loc) throw new Error('Location required'); return api.startAttendance(loc); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); setError(null); },
    onError: (e: Error) => setError(e.message),
  });

  const end = useMutation({
    mutationFn: async () => { const loc = await getLocation(); if (!loc) throw new Error('Location required'); return api.endAttendance(loc); },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); setError(null); },
    onError: (e: Error) => setError(e.message),
  });

  const brkStart = useMutation({
    mutationFn: () => api.attendanceBreakStart(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); setError(null); },
    onError: (e: Error) => setError(e.message),
  });

  const brkEnd = useMutation({
    mutationFn: () => api.attendanceBreakEnd(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); setError(null); },
    onError: (e: Error) => setError(e.message),
  });

  const s = status.data;
  const isActive = s?.status === 'active';
  const isOnBreak = s?.status === 'paused';
  const isCompleted = s?.status === 'completed';

  const formatHours = (h?: number | string) => {
    if (h == null) return '--';
    const val = typeof h === 'string' ? parseFloat(h) : h;
    if (isNaN(val) || val < 0) return '0h 0m';
    const hrs = Math.floor(val);
    const min = Math.round((val - hrs) * 60);
    return `${hrs}h ${min}m`;
  };

  return (
    <Screen edges={['left', 'right']} title="Attendance" subtitle="Start, pause, and end your work day.">
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
        {status.isLoading ? <LoadingBlock /> : null}
        {!status.isLoading && !s ? <EmptyState title="No status" message="Could not load attendance status." /> : null}
        {s ? (
          <>
            <Card style={{ backgroundColor: '#ffffff', padding: 20, gap: 12 }}>
              <Row>
                <Badge label={isActive ? 'Active' : isCompleted ? 'Completed' : isOnBreak ? 'On break' : 'Not started'}
                  tone={isActive ? 'success' : isOnBreak ? 'warning' : isCompleted ? 'neutral' : 'danger'} />
                {s.started_at ? <Pill icon="play" label={`Started ${s.started_at}`} /> : null}
                {s.total_break_minutes ? <Pill icon="coffee" label={`${s.total_break_minutes} min break`} /> : null}
              </Row>
              <View>
                <Text style={{ color: colors.ink, fontSize: 40, fontWeight: '700' }}>{formatHours(s.total_hours ?? 0)}</Text>
                <Text style={{ color: colors.muted }}>Worked today</Text>
              </View>
              {error ? <Text style={{ color: colors.danger, marginTop: 8 }}>{error}</Text> : null}
            </Card>

            {!isCompleted ? (
              <Row style={{ marginVertical: spacing.sm }}>
                {s.status === 'not_started' || !s.has_started ? (
                  <AppButton label="Start Day" onPress={() => start.mutate()} loading={start.isPending} />
                ) : null}
                {isActive && !isOnBreak ? <AppButton label="Break Start" onPress={() => brkStart.mutate()} loading={brkStart.isPending} variant="secondary" /> : null}
                {isOnBreak ? <AppButton label="Break End" onPress={() => brkEnd.mutate()} loading={brkEnd.isPending} variant="secondary" /> : null}
                {isActive ? <AppButton label="End Day" onPress={() => end.mutate()} loading={end.isPending} variant="primary" /> : null}
              </Row>
            ) : (
              <Card>
                <Text style={{ color: colors.muted, textAlign: 'center' }}>Day completed · next day will start fresh</Text>
              </Card>
            )}
          </>
        ) : null}

        <Text style={{ color: colors.ink, fontWeight: '900', fontSize: 17, marginTop: spacing.md, marginBottom: spacing.sm }}>History</Text>
        {history.isLoading ? <LoadingBlock /> : null}
        {history.data?.records?.length === 0 ? <EmptyState title="No records" message="Your attendance history will appear here." /> : null}
        {history.data?.records?.map((r: any) => (
          <Card key={r.id}>
            <Row>
              <Badge label={r.status === 'paused' ? 'On Break' : r.status ?? 'completed'} tone={r.status === 'active' ? 'success' : r.status === 'paused' ? 'warning' : 'neutral'} />
              <Text style={{ color: colors.ink, fontWeight: '700' }}>{apiDay(r.date ?? r.created_at)}</Text>
            </Row>
            <Text style={{ color: colors.muted }}>Hours: {formatHours(r.total_hours)}</Text>
            {r.total_break_minutes != null ? <Text style={{ color: colors.muted }}>Break: {r.total_break_minutes} min</Text> : null}
            {r.started_at && r.ended_at ? <Text style={{ color: colors.muted }}>{r.started_at} - {r.ended_at}</Text> : null}
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}

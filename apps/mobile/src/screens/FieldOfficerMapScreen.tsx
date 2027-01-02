import { Linking, Platform, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { AppButton, Badge, Card, EmptyState, LoadingBlock, Row, Screen } from '../components/ui';
import { colors } from '../theme/theme';

export function FieldOfficerMapScreen() {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['field-officers', 'locations'],
    queryFn: api.fieldOfficerLocations,
    refetchInterval: 60000,
  });

  const openInMaps = (lat: number, lng: number, name: string) => {
    const label = encodeURIComponent(name);
    const url = Platform.OS === 'ios'
      ? `maps:0,0?q=${label}@${lat},${lng}`
      : `geo:0,0?q=${lat},${lng}(${label})`;
    Linking.openURL(url).catch(() => {
      const webUrl = `https://www.google.com/maps?q=${lat},${lng}`;
      Linking.openURL(webUrl);
    });
  };

  return (
    <Screen edges={['left', 'right']} title="Field Officers" subtitle="Live locations of field team members.">
      <Row>
        <AppButton label="Refresh" onPress={() => refetch()} variant="ghost" />
      </Row>
      {isLoading ? <LoadingBlock label="Loading officer locations..." /> : null}
      {error ? <Card><Text style={{ color: colors.danger }}>Failed to load locations</Text></Card> : null}
      {data?.officers?.length === 0 ? <EmptyState title="No officers found" message="Other field officers will appear here when they start their day." /> : null}
      {data?.officers?.map((o: any) => (
        <Card key={o.id}>
          <Row>
            <Text style={{ color: colors.ink, fontWeight: '900', flex: 1 }}>{o.name}</Text>
            <Badge label={o.status === 'active' ? 'Active' : o.status === 'paused' ? 'On Break' : o.status === 'completed' ? 'Completed' : 'Not Started'}
              tone={o.status === 'active' ? 'success' : o.status === 'paused' ? 'warning' : 'neutral'} />
          </Row>
          {o.latitude && o.longitude ? (
            <>
              <Text style={{ color: colors.muted }}>📍 {parseFloat(o.latitude).toFixed(6)}, {parseFloat(o.longitude).toFixed(6)}</Text>
              {o.tracked_at ? <Text style={{ color: colors.muted, fontSize: 12 }}>Updated: {o.tracked_at}</Text> : null}
              <AppButton label="Open in Maps" onPress={() => openInMaps(parseFloat(o.latitude), parseFloat(o.longitude), o.name)} variant="secondary" />
            </>
          ) : (
            <Text style={{ color: colors.muted }}>📍 Location not yet available</Text>
          )}
        </Card>
      ))}
    </Screen>
  );
}

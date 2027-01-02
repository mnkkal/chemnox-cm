import { useState } from 'react';
import * as Location from 'expo-location';
import { useNavigation } from '@react-navigation/native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../api/client';
import { HStack } from '../components/gluestack/hstack';
import { Text } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import { ShopsOrdersHeader } from '../components/ShopsOrdersHeader';
import { AppButton, Avatar, Badge, Card, EmptyState, Field, LoadingBlock, Screen } from '../components/ui';
import { colors } from '../theme/theme';
import type { Shop, ShopVisit } from '../types';
import { apiDay, apiTime, dayKey, shortDay, timeLabel } from '../utils/dates';

async function locate() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') throw new Error('Location permission is required');
  const current = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
  return current.coords;
}

function checkedInAt(visit: ShopVisit) {
  const time = apiTime(visit.check_in_time);
  const day = apiDay(visit.check_in_time);
  return [day === dayKey(new Date()) ? '' : shortDay(day), time ? timeLabel(time) : ''].filter(Boolean).join(', ');
}

export function ShopsScreen() {
  const queryClient = useQueryClient();
  const shops = useQuery({ queryKey: ['shops'], queryFn: api.shops });
  const visits = useQuery({ queryKey: ['visits'], queryFn: api.visits });
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [message, setMessage] = useState<{ text: string; failed?: boolean } | null>(null);

  const activeVisit = visits.data?.visits.find((visit) => !visit.check_out_time);

  const create = useMutation({
    mutationFn: () => api.createShop({ name: name.trim(), mobile, address }),
    onSuccess: () => {
      setMessage({ text: `${name.trim()} was added.` });
      setName('');
      setMobile('');
      setAddress('');
      setShowForm(false);
      queryClient.invalidateQueries({ queryKey: ['shops'] });
    },
  });

  const checkIn = useMutation({
    mutationFn: async (shop: Shop) => {
      const coords = await locate();
      return api.checkIn({ shop_id: shop.id, latitude: coords.latitude, longitude: coords.longitude });
    },
    onMutate: () => setMessage(null),
    onSuccess: (_, shop) => setMessage({ text: `Checked in at ${shop.name}.` }),
    onError: (err) => setMessage({ text: err instanceof Error ? err.message : 'Check-in failed', failed: true }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['visits'] }),
  });

  const checkOut = useMutation({
    mutationFn: async (visit: ShopVisit) => {
      const coords = await locate();
      return api.checkOut({ visit_id: visit.id, latitude: coords.latitude, longitude: coords.longitude });
    },
    onMutate: () => setMessage(null),
    onSuccess: () => setMessage({ text: 'Checked out.' }),
    onError: (err) => setMessage({ text: err instanceof Error ? err.message : 'Check-out failed', failed: true }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['visits'] }),
  });

  if (showForm) {
    return (
      <Screen background={colors.surface} title="Add dealer" subtitle="Save a shop so you can record visits and orders for it.">
        <Field label="Shop name" value={name} onChangeText={setName} />
        <Field label="Mobile" keyboardType="phone-pad" value={mobile} onChangeText={setMobile} />
        <Field label="Address" value={address} onChangeText={setAddress} multiline />
        <AppButton label="Save dealer" onPress={() => create.mutate()} loading={create.isPending} disabled={!name.trim()} />
        {create.error ? <Text className="text-destructive">{create.error instanceof Error ? create.error.message : 'Save failed'}</Text> : null}
        <AppButton label="Cancel" onPress={() => setShowForm(false)} variant="ghost" />
      </Screen>
    );
  }

  return (
    <Screen background={colors.surface}>
      <ShopsOrdersHeader current="Shops" action={{ icon: 'plus', label: 'Add Dealer', onPress: () => { create.reset(); setMessage(null); setShowForm(true); } }} />
      {message ? <Text className={message.failed ? 'text-destructive' : 'text-success'}>{message.text}</Text> : null}
      {shops.isLoading ? <LoadingBlock /> : null}
      {shops.isError ? <EmptyState icon="wifi-off" title="Could not load shops" message="Check your connection and try again." /> : null}
      {visits.isError ? <Text size="sm" className="text-muted-foreground">Today's visits could not be loaded, so check-ins may be missing below.</Text> : null}
      {shops.data?.shops.length === 0 ? (
        <VStack space="lg" className="items-center rounded-3xl bg-peach p-8">
          <EmptyShops />
          <AppButton label="Add first dealer" onPress={() => setShowForm(true)} />
        </VStack>
      ) : null}
      {shops.data?.shops.map((shop) => (
        <ShopCard
          key={shop.id}
          shop={shop}
          // Newest first, so an open visit wins over an earlier finished one.
          visit={visits.data?.visits.find((visit) => visit.shop_id === shop.id)}
          busyElsewhere={!!activeVisit && activeVisit.shop_id !== shop.id}
          checkingIn={checkIn.isPending && checkIn.variables?.id === shop.id}
          checkingOut={checkOut.isPending}
          onCheckIn={() => checkIn.mutate(shop)}
          onCheckOut={(visit) => checkOut.mutate(visit)}
        />
      ))}
    </Screen>
  );
}

function EmptyShops() {
  return (
    <VStack space="xs">
      <Text size="xl" className="text-center font-semibold">No shops yet</Text>
      <Text className="text-center text-muted-foreground">Add your first dealer to record a visit or create an order.</Text>
    </VStack>
  );
}

function ShopCard({ shop, visit, busyElsewhere, checkingIn, checkingOut, onCheckIn, onCheckOut }: {
  shop: Shop;
  visit?: ShopVisit;
  busyElsewhere: boolean;
  checkingIn: boolean;
  checkingOut: boolean;
  onCheckIn: () => void;
  onCheckOut: (visit: ShopVisit) => void;
}) {
  const navigation = useNavigation<any>();
  const open = visit && !visit.check_out_time;
  const place = shop.address || shop.gps_address || 'No address';

  return (
    <Card style={visit ? { backgroundColor: colors.peach, padding: 20, gap: 14 } : { borderWidth: 1, borderColor: colors.outline, padding: 20, gap: 14 }}>
      <HStack space="md" className="items-start">
        <Avatar name={shop.name} size="sm" />
        <VStack className="flex-1">
          <Text size="lg" className="font-semibold">{shop.name}</Text>
          <Text size="sm" className="text-muted-foreground">{place}{visit ? ` · Checked in ${checkedInAt(visit)}` : ''}</Text>
        </VStack>
        <Badge label={open ? 'In progress' : visit ? 'Visited' : 'Not visited'} tone={open ? 'warning' : visit ? 'success' : 'neutral'} />
      </HStack>
      {shop.mobile ? <Text className="text-muted-foreground">Mobile: {shop.mobile}</Text> : null}
      <HStack space="sm" className="flex-wrap justify-end">
        <AppButton label="Show Products" variant="secondary" onPress={() => navigation.navigate('Products')} />
        {open
          ? <AppButton label="Check Out" onPress={() => onCheckOut(visit)} loading={checkingOut} />
          : <AppButton label={visit ? 'Check In Again' : 'Check In'} onPress={onCheckIn} loading={checkingIn} disabled={busyElsewhere} />}
      </HStack>
      {busyElsewhere && !visit ? <Text size="xs" className="text-right text-muted-foreground">Check out of your current visit first.</Text> : null}
    </Card>
  );
}

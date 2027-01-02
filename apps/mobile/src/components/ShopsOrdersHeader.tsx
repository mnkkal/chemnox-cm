import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../store/authStore';
import { Box } from './gluestack/box';
import { HStack } from './gluestack/hstack';
import { Text } from './gluestack/text';
import { VStack } from './gluestack/vstack';
import { Avatar, HeaderButton, IconName, Segmented } from './ui';

const VIEWS = [{ value: 'Shops', label: 'Shop Visits' }, { value: 'Orders', label: 'Orders' }];

/** Shared top of the Shops and Orders tabs; the switch moves between the two tabs. */
export function ShopsOrdersHeader({ current, action }: {
  current: 'Shops' | 'Orders';
  action: { icon: IconName; label: string; onPress: () => void };
}) {
  const navigation = useNavigation<any>();
  const name = useAuthStore((state) => state.user?.name) ?? 'Team';

  return (
    <VStack space="lg" className="pb-1">
      <HStack space="md" className="items-center">
        <Avatar name={name} size="sm" />
        <Box className="flex-1">
          <Text size="sm" className="text-muted-foreground" numberOfLines={1}>{name}</Text>
          <Text size="lg" className="font-semibold" accessibilityRole="header" numberOfLines={1}>Shops & Orders</Text>
        </Box>
        <HeaderButton {...action} outlined />
      </HStack>
      <Segmented outlined options={VIEWS} value={current} onChange={(value) => { if (value !== current) navigation.navigate(value); }} />
    </VStack>
  );
}

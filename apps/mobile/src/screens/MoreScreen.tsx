import { useMemo } from 'react';
import { useNavigation } from '@react-navigation/native';
import { Feather } from '@expo/vector-icons';
import { Box } from '../components/gluestack/box';
import { Card } from '../components/gluestack/card';
import { Pressable } from '../components/gluestack/pressable';
import { Text } from '../components/gluestack/text';
import { AppButton, Avatar, IconName, IconTile, Screen } from '../components/ui';
import { colors } from '../theme/theme';
import { useAuthStore } from '../store/authStore';

export function MoreScreen() {
  const navigation = useNavigation<any>();
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);

  const isAdmin = useMemo(() => {
    if (!user?.permissions) return false;
    return (
      user.permissions.includes('all') ||
      user.permissions.includes('settings.roles') ||
      user.permissions.includes('settings.roles.create') ||
      user.permissions.includes('settings.roles.edit')
    );
  }, [user]);

  const items = useMemo(() => {
    const list = [
      { label: 'Attendance', route: 'Attendance', icon: 'clock' },
      { label: 'Expenses', route: 'Expenses', icon: 'credit-card' },
      { label: 'Payments', route: 'Payments', icon: 'dollar-sign' },
      { label: 'Products', route: 'Products', icon: 'package' },
      { label: 'GTIN Scan', route: 'Scanner', icon: 'maximize' },
      { label: 'Product Demo', route: 'ProductDemo', icon: 'target' },
      { label: 'Field Officer Map', route: 'FieldOfficerMap', icon: 'map-pin' },
      { label: 'Team Directory', route: 'Users', icon: 'users' },
    ];

    if (isAdmin) {
      list.push({ label: 'Roles & Permissions', route: 'Roles', icon: 'shield' });
    }

    return list;
  }, [isAdmin]);

  return (
    <Screen title="More" subtitle="Additional field-force tools.">
      <Card className="flex-row items-center gap-3 bg-sky">
        <Avatar name={user?.name ?? 'Team'} />
        <Box className="flex-1">
          <Text size="lg" bold numberOfLines={1}>{user?.name ?? 'Team'}</Text>
          <Text size="sm" className="text-foreground/70" numberOfLines={1}>{user?.email}</Text>
        </Box>
      </Card>
      <Card className="gap-0 overflow-hidden p-0">
        {items.map((item, index) => (
          <Pressable
            key={item.route}
            onPress={() => navigation.navigate(item.route)}
            accessibilityRole="button"
            className={`flex-row items-center gap-3 px-4 py-3 active:bg-accent ${index ? 'border-t border-border' : ''}`}
          >
            <IconTile name={item.icon as IconName} />
            <Text className="flex-1 font-semibold">{item.label}</Text>
            <Feather name="chevron-right" size={20} color={colors.muted} />
          </Pressable>
        ))}
      </Card>
      <AppButton label="Sign out" onPress={signOut} variant="ghost" />
    </Screen>
  );
}

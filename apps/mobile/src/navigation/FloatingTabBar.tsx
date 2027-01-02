import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Box } from '../components/gluestack/box';
import { HStack } from '../components/gluestack/hstack';
import { Pressable } from '../components/gluestack/pressable';
import type { IconName } from '../components/ui';
import { colors } from '../theme/theme';

const ICONS: Record<string, IconName> = {
  Home: 'home',
  Tasks: 'check-square',
  Shops: 'map-pin',
  Orders: 'shopping-bag',
  More: 'grid',
};

export function FloatingTabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  if (typing) return null;

  return (
    <Box pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-6" style={{ paddingBottom: Math.max(insets.bottom, 12) + 4 }}>
      <HStack className="items-center justify-between rounded-full p-2" style={{ backgroundColor: 'rgba(98, 102, 104, 0.94)' }}>
        {state.routes.map((route, index) => {
          const active = state.index === index;

          const onPress = () => {
            const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!active && !event.defaultPrevented) navigation.navigate(route.name, route.params);
          };

          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="tab"
              accessibilityLabel={route.name}
              accessibilityState={{ selected: active }}
              className={`h-14 w-14 items-center justify-center rounded-full ${active ? 'bg-card' : 'bg-foreground/35'}`}
            >
              <Feather name={ICONS[route.name] ?? 'circle'} size={22} color={active ? colors.ink : '#fff'} />
            </Pressable>
          );
        })}
      </HStack>
    </Box>
  );
}

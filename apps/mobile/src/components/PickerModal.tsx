import { useState, useMemo } from 'react';
import { FlatList, Modal } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors } from '../theme/theme';
import { Box } from './gluestack/box';
import { HStack } from './gluestack/hstack';
import { Input, InputField, InputSlot } from './gluestack/input';
import { Pressable } from './gluestack/pressable';
import { Text } from './gluestack/text';

type PickerItem = {
  id: number | string;
  label: string;
  sublabel?: string;
};

type Props = {
  visible: boolean;
  title: string;
  items: PickerItem[];
  searchPlaceholder?: string;
  onSelect: (item: PickerItem) => void;
  onClose: () => void;
  emptyMessage?: string;
};

export function PickerModal({ visible, title, items, searchPlaceholder, onSelect, onClose, emptyMessage }: Props) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!query.trim()) return items;
    const q = query.toLowerCase();
    return items.filter((i) => i.label.toLowerCase().includes(q) || (i.sublabel?.toLowerCase() ?? '').includes(q));
  }, [items, query]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Box className="flex-1 justify-end bg-black/40">
        <Box className="max-h-[80%] rounded-t-2xl bg-card pb-8">
          <HStack className="items-center justify-between border-b border-border p-4">
            <Text size="lg" bold>{title}</Text>
            <Pressable onPress={() => { setQuery(''); onClose(); }} hitSlop={12} accessibilityRole="button" accessibilityLabel="Close">
              <Feather name="x" size={22} color={colors.muted} />
            </Pressable>
          </HStack>
          <Box className="p-4">
            <Input className="min-h-12 rounded-lg bg-background">
              <InputSlot><Feather name="search" size={18} color={colors.muted} /></InputSlot>
              <InputField
                className="text-base"
                placeholder={searchPlaceholder ?? 'Search...'}
                placeholderTextColor="#94a3b8"
                autoCapitalize="none"
                autoCorrect={false}
                value={query}
                onChangeText={setQuery}
              />
            </Input>
          </Box>
          {filtered.length === 0 ? (
            <Box className="items-center p-6">
              <Text className="text-muted-foreground">{emptyMessage ?? 'No items found'}</Text>
            </Box>
          ) : (
            <FlatList
              data={filtered}
              keyExtractor={(item) => String(item.id)}
              keyboardShouldPersistTaps="handled"
              style={{ maxHeight: 400 }}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => { setQuery(''); onSelect(item); }}
                  accessibilityRole="button"
                  className="border-b border-border px-4 py-3 active:bg-accent"
                >
                  <Text className="font-semibold">{item.label}</Text>
                  {item.sublabel ? <Text size="xs" className="text-muted-foreground">{item.sublabel}</Text> : null}
                </Pressable>
              )}
            />
          )}
        </Box>
      </Box>
    </Modal>
  );
}

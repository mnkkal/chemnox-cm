import { PropsWithChildren, ReactNode } from 'react';
import { Pressable, ScrollView, TextInputProps, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { colors } from '../theme/theme';
import { Badge as GBadge, BadgeText } from './gluestack/badge';
import { Box } from './gluestack/box';
import { Button, ButtonSpinner, ButtonText } from './gluestack/button';
import { Card as GCard } from './gluestack/card';
import { FormControl, FormControlError, FormControlErrorText, FormControlLabel, FormControlLabelText } from './gluestack/form-control';
import { HStack } from './gluestack/hstack';
import { Input, InputField, InputSlot } from './gluestack/input';
import { Spinner } from './gluestack/spinner';
import { Text } from './gluestack/text';
import { VStack } from './gluestack/vstack';

export type IconName = keyof typeof Feather.glyphMap;

type ScreenProps = PropsWithChildren<{
  title?: string;
  subtitle?: string;
  scroll?: boolean;
  background?: string;
  edges?: Array<'top' | 'bottom' | 'left' | 'right'>;
}>;

export function Screen({ title, subtitle, children, scroll = true, edges, background = colors.canvas }: ScreenProps) {
  // Screens under the floating tab bar leave room to scroll clear of it.
  const underTabBar = !edges || edges.includes('top');
  const content = (
    <VStack space="md" className={`p-4 ${underTabBar ? 'pb-32' : ''}`}>
      {title ? (
        <VStack space="xs" className="pb-1">
          <Text size="3xl" bold accessibilityRole="header">{title}</Text>
          {subtitle ? <Text size="sm" className="text-muted-foreground">{subtitle}</Text> : null}
        </VStack>
      ) : null}
      {children}
    </VStack>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: background }} edges={edges ?? ['top', 'left', 'right']}>
      {scroll ? <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>{content}</ScrollView> : content}
    </SafeAreaView>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  return <GCard className="gap-2" style={style}>{children}</GCard>;
}

const buttonVariants = {
  primary: 'default',
  secondary: 'secondary',
  danger: 'destructive',
  ghost: 'outline',
} as const;

export function AppButton({ label, onPress, variant = 'primary', disabled, loading }: {
  label: string;
  onPress: () => void;
  variant?: keyof typeof buttonVariants;
  disabled?: boolean;
  loading?: boolean;
}) {
  const filled = variant === 'primary' || variant === 'danger';

  return (
    <Button
      variant={buttonVariants[variant]}
      isDisabled={disabled || loading}
      onPress={onPress}
      className={`min-h-12 rounded-full px-5 ${variant === 'ghost' ? 'border-foreground/20 shadow-none' : ''}`}
      accessibilityLabel={label}
    >
      {loading ? <ButtonSpinner color={filled ? '#fff' : colors.primary} /> : null}
      <ButtonText className="font-semibold">{label}</ButtonText>
    </Button>
  );
}

export function Field({ label, error, icon, trailing, onPress, editable, multiline, ...props }: TextInputProps & {
  label: string;
  error?: string;
  icon?: IconName;
  trailing?: ReactNode;
}) {
  const pressable = editable === false && !!onPress;
  const input = (
    <Input
      isInvalid={!!error}
      pointerEvents={pressable ? 'none' : 'auto'}
      className={`${multiline ? 'min-h-24' : 'min-h-14'} rounded-2xl px-4 shadow-none ${editable === false ? 'bg-muted' : 'bg-background'}`}
    >
      {icon ? <InputSlot><Feather name={icon} size={18} color={colors.muted} /></InputSlot> : null}
      <InputField
        placeholderTextColor="#94a3b8"
        editable={editable}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        accessibilityLabel={label}
        className="text-base"
        {...props}
      />
      {trailing}
    </Input>
  );

  return (
    <FormControl isInvalid={!!error}>
      <FormControlLabel>
        <FormControlLabelText className="flex-1 text-sm">{label}</FormControlLabelText>
      </FormControlLabel>
      {pressable ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>{input}</Pressable> : input}
      {error ? (
        <FormControlError>
          <FormControlErrorText>{error}</FormControlErrorText>
        </FormControlError>
      ) : null}
    </FormControl>
  );
}

export function Row({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  return <HStack space="sm" className="flex-wrap items-center" style={style}>{children}</HStack>;
}

const badgeTones = {
  neutral: { box: 'bg-muted', text: 'text-foreground' },
  success: { box: 'bg-success-soft', text: 'text-success-ink' },
  warning: { box: 'bg-warning-soft', text: 'text-warning-ink' },
  danger: { box: 'bg-destructive/10', text: 'text-destructive' },
};

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: keyof typeof badgeTones }) {
  return (
    <GBadge className={`self-center rounded-full px-2.5 py-1 ${badgeTones[tone].box}`}>
      <BadgeText className={`normal-case font-semibold ${badgeTones[tone].text}`}>{label}</BadgeText>
    </GBadge>
  );
}

export function IconTile({ name }: { name: IconName }) {
  return (
    <Box className="h-11 w-11 items-center justify-center rounded-full bg-secondary">
      <Feather name={name} size={20} color={colors.primary} />
    </Box>
  );
}

export function EmptyState({ title, message, icon = 'inbox' }: { title: string; message?: string; icon?: IconName }) {
  return (
    <GCard className="items-center gap-2 py-8">
      <IconTile name={icon} />
      <Text bold className="text-center">{title}</Text>
      {message ? <Text size="sm" className="text-center text-muted-foreground">{message}</Text> : null}
    </GCard>
  );
}

export function LoadingBlock({ label = 'Loading...' }: { label?: string }) {
  return (
    <GCard className="items-center gap-2 py-8">
      <Spinner color={colors.primary} />
      <Text size="sm" className="text-muted-foreground">{label}</Text>
    </GCard>
  );
}

export const tints = { peach: 'bg-peach', mint: 'bg-mint', sky: 'bg-sky', white: 'bg-card' } as const;
export type Tint = keyof typeof tints;

/** Small outlined capsule for a date, time or count. */
export function Pill({ label, icon }: { label: string; icon?: IconName }) {
  return (
    <HStack space="sm" className="min-h-10 items-center rounded-full border border-foreground px-4">
      {icon ? <Feather name={icon} size={16} color={colors.ink} /> : null}
      <Text size="sm">{label}</Text>
    </HStack>
  );
}

export function RoundButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-12 w-12 items-center justify-center rounded-full border border-foreground/30 active:bg-foreground/5"
    >
      <Feather name={icon} size={20} color={colors.ink} />
    </Pressable>
  );
}

export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();

  return (
    <Box className={`${size === 'sm' ? 'h-11 w-11' : 'h-14 w-14'} items-center justify-center rounded-full bg-primary`}>
      <Text size={size === 'sm' ? 'sm' : 'lg'} bold className="text-primary-foreground">{initials || '?'}</Text>
    </Box>
  );
}

type Option = { value: string; label: string };
type ChoiceProps = { options: Option[]; value: string; onChange: (value: string) => void };

/** Row of capsules that wraps, for filters and short choices. */
export function Chips({ options, value, onChange }: ChoiceProps) {
  return (
    <HStack space="sm" className="flex-wrap">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className={`min-h-11 justify-center rounded-full border px-4 ${active ? 'border-primary bg-primary' : 'border-input bg-card'}`}
          >
            <Text size="sm" className={`font-medium ${active ? 'text-primary-foreground' : 'text-foreground'}`}>{option.label}</Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}

/** Two or three views of the same screen. */
export function Segmented({ options, value, onChange, outlined }: ChoiceProps & { outlined?: boolean }) {
  return (
    <HStack className={`rounded-full bg-card p-1 ${outlined ? 'border border-outline' : ''}`}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={`min-h-11 flex-1 items-center justify-center rounded-full ${active ? 'bg-primary' : ''}`}
          >
            <Text className={`font-medium ${active ? 'text-primary-foreground' : 'text-foreground'}`}>{option.label}</Text>
          </Pressable>
        );
      })}
    </HStack>
  );
}

/** Compact capsule button with an icon, for screen headers. */
export function HeaderButton({ icon, label, onPress, outlined }: { icon: IconName; label: string; onPress: () => void; outlined?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={`min-h-11 flex-row items-center gap-2 rounded-full px-5 active:opacity-80 ${outlined ? 'border border-outline bg-card' : 'bg-primary'}`}
    >
      <Feather name={icon} size={16} color={outlined ? colors.ink : '#fff'} />
      <Text size="sm" className={`font-semibold ${outlined ? 'text-foreground' : 'text-primary-foreground'}`}>{label}</Text>
    </Pressable>
  );
}

/** Large title whose last words sit on a blue block. */
export function Headline({ text, mark }: { text: string; mark: string }) {
  return (
    <HStack className="flex-wrap items-center gap-x-2 gap-y-1.5" accessible accessibilityRole="header" accessibilityLabel={`${text} ${mark}`}>
      <Text size="3xl" className="font-medium">{text}</Text>
      <Box className="rounded-2xl bg-highlight px-3 py-1">
        <Text size="3xl" className="font-medium text-primary-foreground">{mark}</Text>
      </Box>
    </HStack>
  );
}

/** White outlined card that opens one task, used in pairs. */
export function ActionCard({ icon, tint = colors.ink, title, note, onPress }: {
  icon: keyof typeof MaterialIcons.glyphMap;
  tint?: string;
  title: string;
  note: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${note}`}
      className="flex-1 gap-3 rounded-2xl border border-outline bg-card p-5 active:bg-muted"
    >
      <MaterialIcons name={icon} size={24} color={tint} />
      <Box>
        <Text size="lg" className="font-semibold">{title}</Text>
        <Text size="sm" className="text-muted-foreground">{note}</Text>
      </Box>
    </Pressable>
  );
}

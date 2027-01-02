import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { HStack } from '../components/gluestack/hstack';
import { Image } from '../components/gluestack/image';
import { InputSlot } from '../components/gluestack/input';
import { Pressable } from '../components/gluestack/pressable';
import { Text } from '../components/gluestack/text';
import { VStack } from '../components/gluestack/vstack';
import { AppButton, Card, Field, RoundButton } from '../components/ui';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/theme';

export function LoginScreen() {
  const navigation = useNavigation<any>();
  const signIn = useAuthStore((state) => state.signIn);
  const storedBaseUrl = useAuthStore((state) => state.apiBaseUrl);
  const [apiBaseUrl, setApiBaseUrl] = useState(storedBaseUrl);
  const [showServer, setShowServer] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !!email.trim() && !!password && !!apiBaseUrl.trim();

  async function submit() {
    if (!ready || loading) return;
    setLoading(true);
    setError(null);
    try {
      await signIn({ email: email.trim(), password, apiBaseUrl });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
          <VStack space="2xl" className="flex-1 px-6 py-4">
            <HStack className="items-center justify-between">
              <RoundButton icon="arrow-left" label="Back" onPress={() => navigation.goBack()} />
              <Image source={require('../../assets/chemnox-logo.png')} size="none" className="h-14 w-36" resizeMode="contain" alt="Chemnox" />
            </HStack>

            <VStack space="xs" className="pt-4">
              <Text size="4xl" bold accessibilityRole="header">Welcome back</Text>
              <Text className="text-muted-foreground">Sign in to start your field day.</Text>
            </VStack>

            <Card style={{ gap: 16, padding: 20 }}>
              <Field
                icon="mail"
                label="Email"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
                placeholder="employee@chemnox.in"
              />
              <Field
                icon="lock"
                label="Password"
                autoCapitalize="none"
                autoComplete="current-password"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
                onSubmitEditing={submit}
                returnKeyType="go"
                placeholder="Password"
                trailing={(
                  <InputSlot
                    onPress={() => setShowPassword(!showPassword)}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Feather name={showPassword ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
                  </InputSlot>
                )}
              />
              {error ? <Text size="sm" className="text-destructive" accessibilityLiveRegion="polite">{error}</Text> : null}
              <AppButton label="Sign in" onPress={submit} loading={loading} disabled={!ready} />
            </Card>

            <VStack space="sm" className="mt-auto">
              <Pressable
                onPress={() => setShowServer(!showServer)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showServer }}
                className="min-h-11 flex-row items-center justify-center gap-2"
              >
                <Feather name="server" size={14} color={colors.muted} />
                <Text size="sm" className="shrink text-muted-foreground" numberOfLines={1}>{apiBaseUrl.replace(/^https?:\/\//, '') || 'Set server'}</Text>
                <Feather name={showServer ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
              </Pressable>
              {showServer ? (
                <Field label="Server address" autoCapitalize="none" autoCorrect={false} keyboardType="url" value={apiBaseUrl} onChangeText={setApiBaseUrl} placeholder="https://app.chemnox.in" />
              ) : null}
            </VStack>
          </VStack>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

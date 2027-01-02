import './global.css';
import { StatusBar } from 'expo-status-bar';
import { GluestackUIProvider } from './src/components/gluestack/gluestack-ui-provider';
import { AppProviders } from './src/providers/AppProviders';
import { RootNavigator } from './src/navigation/RootNavigator';

export default function App() {
  return (
    <GluestackUIProvider mode="light">
      <AppProviders>
        <RootNavigator />
        <StatusBar style="dark" />
      </AppProviders>
    </GluestackUIProvider>
  );
}

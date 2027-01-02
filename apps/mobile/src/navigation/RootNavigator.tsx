import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../store/authStore';
import { colors } from '../theme/theme';
import { FloatingTabBar } from './FloatingTabBar';
import { HeaderButton, RoundButton } from '../components/ui';
import { WelcomeScreen } from '../screens/WelcomeScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { TasksScreen } from '../screens/TasksScreen';
import { ShopsScreen } from '../screens/ShopsScreen';
import { OrdersScreen } from '../screens/OrdersScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { AttendanceScreen } from '../screens/AttendanceScreen';
import { CollectionsScreen } from '../screens/CollectionsScreen';
import { ProductsScreen } from '../screens/ProductsScreen';
import { ScannerScreen } from '../screens/ScannerScreen';
import { ProductDemoScreen } from '../screens/ProductDemoScreen';
import { OrderDetailScreen } from '../screens/OrderDetailScreen';
import { FieldOfficerMapScreen } from '../screens/FieldOfficerMapScreen';
import { UsersScreen } from '../screens/UsersScreen';
import { RolesScreen } from '../screens/RolesScreen';

export type RootStackParamList = {
  Welcome: undefined;
  Login: undefined;
  Main: { screen?: string; params?: { editOrderId?: number } } | undefined;
  Attendance: undefined;
  Expenses: { create?: boolean } | undefined;
  Payments: undefined;
  Products: undefined;
  Scanner: undefined;
  ProductDemo: { product?: { sku: string; name: string } } | undefined;
  OrderDetail: { orderId: number };
  FieldOfficerMap: undefined;
  Users: undefined;
  Roles: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator();
const whiteScreen = { headerStyle: { backgroundColor: colors.surface }, contentStyle: { backgroundColor: colors.surface } };

function SplashScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas, gap: 10 }}>
      <ActivityIndicator color={colors.primary} />
      <Text style={{ color: colors.muted }}>Preparing Chemnox...</Text>
    </View>
  );
}

function MainTabs() {
  return (
    <Tab.Navigator
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: colors.canvas } }}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Tasks" component={TasksScreen} />
      <Tab.Screen name="Shops" component={ShopsScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}

export function RootNavigator() {
  const { token, hydrated, hydrate } = useAuthStore();

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  if (!hydrated) {
    return <SplashScreen />;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={({ navigation }) => ({
          // Each screen shows its own large title, so the header only carries the back button.
          title: '',
          headerStyle: { backgroundColor: colors.canvas },
          headerShadowVisible: false,
          headerBackVisible: false,
          headerLeft: () => <RoundButton icon="arrow-left" label="Back" onPress={() => navigation.goBack()} />,
          contentStyle: { backgroundColor: colors.canvas },
        })}
      >
        {token ? (
          <>
            <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
            <Stack.Screen name="Attendance" component={AttendanceScreen} />
            <Stack.Screen name="Expenses" component={CollectionsScreen} options={whiteScreen} />
            <Stack.Screen name="Payments" component={CollectionsScreen} options={whiteScreen} />
            <Stack.Screen
              name="Products"
              component={ProductsScreen}
              options={({ navigation }) => ({
                ...whiteScreen,
                headerRight: () => <HeaderButton icon="maximize" label="Scan Code" onPress={() => navigation.navigate('Scanner')} />,
              })}
            />
            <Stack.Screen name="Scanner" component={ScannerScreen} />
            <Stack.Screen name="ProductDemo" component={ProductDemoScreen} />
            <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
            <Stack.Screen name="FieldOfficerMap" component={FieldOfficerMapScreen} />
            <Stack.Screen name="Users" component={UsersScreen} />
            <Stack.Screen name="Roles" component={RolesScreen} />
          </>
        ) : (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ headerShown: false }} />
            <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

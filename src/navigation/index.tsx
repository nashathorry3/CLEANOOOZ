import React from 'react';
import { Text } from 'react-native';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import LoginScreen from '@/screens/LoginScreen';
import DashboardScreen from '@/screens/DashboardScreen';
import ProductsScreen from '@/screens/ProductsScreen';
import ProductDetailScreen from '@/screens/ProductDetailScreen';
import ProductFormScreen from '@/screens/ProductFormScreen';
import StockHubScreen from '@/screens/StockHubScreen';
import StockOperationScreen from '@/screens/StockOperationScreen';
import ScannerScreen from '@/screens/ScannerScreen';
import MovementsScreen from '@/screens/MovementsScreen';
import WorkersScreen from '@/screens/WorkersScreen';
import ReportsScreen from '@/screens/ReportsScreen';
import SettingsScreen from '@/screens/SettingsScreen';
import { Loading } from '@/components/ui';
import { S } from '@/lib/strings';
import { useAuthStore } from '@/stores/authStore';
import { colors, fonts } from '@/theme';
import type { OwnerTabParamList, RootStackParamList, WorkerTabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const OwnerTab = createBottomTabNavigator<OwnerTabParamList>();
const WorkerTab = createBottomTabNavigator<WorkerTabParamList>();

const navTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.card,
    text: colors.text,
    border: colors.border,
  },
};

const headerOptions = {
  headerTitleStyle: { fontFamily: fonts.bold },
  headerTitleAlign: 'center' as const,
};

function tabIcon(emoji: string) {
  return ({ focused }: { focused: boolean }) => (
    <Text style={{ fontSize: 20, opacity: focused ? 1 : 0.45 }}>{emoji}</Text>
  );
}

const tabOptions = {
  ...headerOptions,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.textMuted,
  tabBarLabelStyle: { fontFamily: fonts.semiBold, fontSize: 11 },
};

function OwnerTabs() {
  return (
    <OwnerTab.Navigator screenOptions={tabOptions}>
      <OwnerTab.Screen
        name="Dashboard"
        component={DashboardScreen}
        options={{ title: S.tabDashboard, tabBarIcon: tabIcon('🏠') }}
      />
      <OwnerTab.Screen
        name="Products"
        component={ProductsScreen}
        options={{ title: S.tabProducts, tabBarIcon: tabIcon('📦') }}
      />
      <OwnerTab.Screen
        name="Stock"
        component={StockHubScreen}
        options={{ title: S.tabStock, tabBarIcon: tabIcon('🔄') }}
      />
      <OwnerTab.Screen
        name="Movements"
        component={MovementsScreen}
        options={{ title: S.tabMovements, tabBarIcon: tabIcon('🧾') }}
      />
      <OwnerTab.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ title: S.tabMore, tabBarIcon: tabIcon('⚙️') }}
      />
    </OwnerTab.Navigator>
  );
}

// شاشة العامل مبسطة: عمليات سريعة + أصناف + حركاته + حسابه
function WorkerTabs() {
  return (
    <WorkerTab.Navigator screenOptions={tabOptions}>
      <WorkerTab.Screen
        name="WorkerHome"
        component={StockHubScreen}
        options={{ title: S.workerHome, tabBarIcon: tabIcon('🔄'), tabBarLabel: S.tabStock }}
      />
      <WorkerTab.Screen
        name="WorkerProducts"
        component={ProductsScreen}
        options={{ title: S.tabProducts, tabBarIcon: tabIcon('📦') }}
      />
      <WorkerTab.Screen
        name="WorkerMovements"
        component={MovementsScreen}
        options={{ title: S.tabMovements, tabBarIcon: tabIcon('🧾') }}
      />
      <WorkerTab.Screen
        name="WorkerSettings"
        component={SettingsScreen}
        options={{ title: S.tabMore, tabBarIcon: tabIcon('⚙️') }}
      />
    </WorkerTab.Navigator>
  );
}

export default function RootNavigator() {
  const { session, profile, initializing } = useAuthStore();

  if (initializing) return <Loading />;

  return (
    <NavigationContainer theme={navTheme}>
      {!session || !profile ? (
        <LoginScreen />
      ) : (
        <Stack.Navigator screenOptions={headerOptions}>
          {profile.role === 'owner' ? (
            <Stack.Screen name="OwnerTabs" component={OwnerTabs} options={{ headerShown: false }} />
          ) : (
            <Stack.Screen name="WorkerTabs" component={WorkerTabs} options={{ headerShown: false }} />
          )}
          <Stack.Screen
            name="ProductDetail"
            component={ProductDetailScreen}
            options={{ title: S.productDetails }}
          />
          <Stack.Screen
            name="ProductForm"
            component={ProductFormScreen}
            options={({ route }) => ({
              title: route.params?.productId ? S.editProduct : S.addProduct,
            })}
          />
          <Stack.Screen name="StockOperation" component={StockOperationScreen} />
          <Stack.Screen
            name="Scanner"
            component={ScannerScreen}
            options={{ title: S.scanBarcode }}
          />
          <Stack.Screen name="Workers" component={WorkersScreen} options={{ title: S.workers }} />
          <Stack.Screen name="Reports" component={ReportsScreen} options={{ title: S.reports }} />
        </Stack.Navigator>
      )}
    </NavigationContainer>
  );
}

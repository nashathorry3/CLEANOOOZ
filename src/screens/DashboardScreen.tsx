import React from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppText, Card, Loading } from '@/components/ui';
import { StatCard } from '@/components/StatCard';
import { ProductCard } from '@/components/ProductCard';
import { MovementRow } from '@/components/MovementRow';
import { useDashboard, useMovements } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { colors, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

export default function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const dashboard = useDashboard();
  const recent = useMovements({}, 10);

  if (dashboard.isLoading) return <Loading />;
  const stats = dashboard.data;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}
      refreshControl={
        <RefreshControl
          refreshing={dashboard.isRefetching}
          onRefresh={() => {
            dashboard.refetch();
            recent.refetch();
          }}
        />
      }
    >
      <View style={styles.grid}>
        <StatCard label={S.productsCount} value={String(stats?.productsCount ?? 0)} />
        <StatCard
          label={S.stockValue}
          value={`${(stats?.stockValue ?? 0).toLocaleString('ar')} ${S.currency}`}
          color={colors.stockIn}
        />
        <StatCard
          label={S.lowStockCount}
          value={String(stats?.lowStock.length ?? 0)}
          color={colors.warning}
        />
        <StatCard label={S.todayMovements} value={String(stats?.todayMovements ?? 0)} />
      </View>

      {stats && stats.lowStock.length > 0 && (
        <Card style={{ backgroundColor: colors.warningBg, borderColor: colors.warning }}>
          <AppText bold size={16} style={{ color: colors.warning, marginBottom: spacing.sm }}>
            ⚠️ {S.lowStockTitle}
          </AppText>
          {stats.lowStock.slice(0, 5).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              showPrice={false}
              onPress={() => navigation.navigate('ProductDetail', { productId: p.id })}
            />
          ))}
        </Card>
      )}

      <View>
        <AppText bold size={17} style={{ marginBottom: spacing.sm }}>
          {S.recentMovements}
        </AppText>
        {(recent.data ?? []).map((m) => (
          <MovementRow key={m.id} movement={m} />
        ))}
        {recent.data?.length === 0 && <AppText muted>{S.empty}</AppText>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  grid: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
});

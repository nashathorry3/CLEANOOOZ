import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Card, Loading } from '@/components/ui';
import { StatCard } from '@/components/StatCard';
import { useMovements } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { colors, spacing, radius } from '@/theme';

export default function ReportsScreen() {
  const movements = useMovements({}, 1000);

  const stats = useMemo(() => {
    const list = movements.data ?? [];
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recent = list.filter((m) => new Date(m.created_at).getTime() >= cutoff);

    let inTotal = 0;
    let outTotal = 0;
    const byProduct = new Map<string, { name: string; count: number }>();

    for (const m of recent) {
      if (m.type === 'in') inTotal += m.quantity;
      else outTotal += m.quantity;
      const key = m.product_id;
      const entry = byProduct.get(key) ?? { name: m.product?.name ?? '—', count: 0 };
      entry.count += m.quantity;
      byProduct.set(key, entry);
    }

    const top = [...byProduct.values()].sort((a, b) => b.count - a.count).slice(0, 8);
    const max = top[0]?.count ?? 1;
    return { inTotal, outTotal, top, max };
  }, [movements.data]);

  if (movements.isLoading) return <Loading />;

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
      <View style={{ flexDirection: 'row-reverse', gap: spacing.md }}>
        <StatCard label={S.inTotal} value={String(stats.inTotal)} color={colors.stockIn} />
        <StatCard label={S.outTotal} value={String(stats.outTotal)} color={colors.stockOut} />
      </View>

      <Card>
        <AppText bold size={17} style={{ marginBottom: spacing.md }}>
          {S.topMoved}
        </AppText>
        {stats.top.length === 0 && <AppText muted>{S.empty}</AppText>}
        {stats.top.map((item) => (
          <View key={item.name} style={{ marginBottom: spacing.md }}>
            <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between' }}>
              <AppText size={14}>{item.name}</AppText>
              <AppText bold size={14}>
                {item.count}
              </AppText>
            </View>
            <View style={styles.barTrack}>
              <View
                style={[
                  styles.barFill,
                  { width: `${Math.max(4, (item.count / stats.max) * 100)}%` },
                ]}
              />
            </View>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  barTrack: {
    height: 10,
    backgroundColor: colors.background,
    borderRadius: radius.full,
    marginTop: 4,
    overflow: 'hidden',
    flexDirection: 'row-reverse',
  },
  barFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.full,
  },
});

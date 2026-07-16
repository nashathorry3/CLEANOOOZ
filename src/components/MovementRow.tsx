import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, Badge } from '@/components/ui';
import { S } from '@/lib/strings';
import { colors, spacing, radius } from '@/theme';
import type { Movement } from '@/types/db';

function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('ar', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function MovementRow({ movement }: { movement: Movement }) {
  const isIn = movement.type === 'in';
  return (
    <View style={styles.row}>
      <View style={{ flex: 1 }}>
        <AppText bold size={15}>
          {movement.product?.name ?? '—'}
        </AppText>
        <AppText muted size={12}>
          {S.by} {movement.profile?.full_name ?? '—'} · {formatDate(movement.created_at)}
        </AppText>
        {movement.note ? (
          <AppText muted size={12}>
            {movement.note}
          </AppText>
        ) : null}
      </View>
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Badge
          text={isIn ? S.typeIn : S.typeOut}
          color={isIn ? colors.stockIn : colors.stockOut}
          bg={isIn ? colors.stockInBg : colors.stockOutBg}
        />
        <AppText bold size={16} style={{ color: isIn ? colors.stockIn : colors.stockOut }}>
          {isIn ? '+' : '-'}
          {movement.quantity}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
});

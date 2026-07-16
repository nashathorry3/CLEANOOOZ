import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { AppText, Badge } from '@/components/ui';
import { S } from '@/lib/strings';
import { colors, spacing, radius } from '@/theme';
import type { Product } from '@/types/db';

export function isLowStock(p: Product) {
  return p.quantity <= p.min_quantity;
}

export function isExpiringSoon(p: Product, days = 30) {
  if (!p.expiry_date) return false;
  const diff = new Date(p.expiry_date).getTime() - Date.now();
  return diff < days * 24 * 60 * 60 * 1000;
}

export function ProductCard({
  product,
  showPrice,
  onPress,
}: {
  product: Product;
  showPrice: boolean;
  onPress?: () => void;
}) {
  const low = isLowStock(product);
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <AppText bold size={16}>
            {product.name}
          </AppText>
          <AppText muted size={13}>
            {product.category?.name ?? '—'} · {product.unit}
          </AppText>
          {showPrice ? (
            <AppText muted size={13}>
              {product.price.toFixed(2)} {S.currency}
            </AppText>
          ) : null}
        </View>
        <View style={styles.qtyBox}>
          <AppText bold size={20} style={{ color: low ? colors.warning : colors.stockIn, textAlign: 'center' }}>
            {product.quantity}
          </AppText>
          <AppText muted size={11} style={{ textAlign: 'center' }}>
            {product.unit}
          </AppText>
        </View>
      </View>
      {(low || isExpiringSoon(product)) && (
        <View style={styles.badges}>
          {low && <Badge text={S.lowStockBadge} color={colors.warning} bg={colors.warningBg} />}
          {isExpiringSoon(product) && (
            <Badge text={S.expiringSoon} color={colors.stockOut} bg={colors.stockOutBg} />
          )}
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
  },
  qtyBox: {
    minWidth: 64,
    backgroundColor: colors.background,
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  badges: {
    flexDirection: 'row-reverse',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});

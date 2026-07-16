import React from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, Badge, Button, Card, Loading } from '@/components/ui';
import { MovementRow } from '@/components/MovementRow';
import { isLowStock } from '@/components/ProductCard';
import { useDeleteProduct, useMovements, useProduct } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductDetail'>;

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <AppText muted size={13}>
        {label}
      </AppText>
      <AppText bold size={14}>
        {value}
      </AppText>
    </View>
  );
}

export default function ProductDetailScreen({ route, navigation }: Props) {
  const { productId } = route.params;
  const isOwner = useAuthStore((s) => s.profile?.role === 'owner');
  const product = useProduct(productId);
  const movements = useMovements({ productId }, 20);
  const deleteProduct = useDeleteProduct();

  if (product.isLoading || !product.data) return <Loading />;
  const p = product.data;

  const onDelete = () => {
    Alert.alert(S.delete, S.deleteProductConfirm, [
      { text: S.cancel, style: 'cancel' },
      {
        text: S.delete,
        style: 'destructive',
        onPress: () =>
          deleteProduct.mutate(p.id, {
            onSuccess: () => navigation.goBack(),
            onError: (e) => Alert.alert(S.error, e.message),
          }),
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
      <Card>
        <View style={{ flexDirection: 'row-reverse', justifyContent: 'space-between', alignItems: 'center' }}>
          <AppText bold size={20}>
            {p.name}
          </AppText>
          {isLowStock(p) && <Badge text={S.lowStockBadge} color={colors.warning} bg={colors.warningBg} />}
        </View>
        <View style={{ marginTop: spacing.md }}>
          <InfoRow label={S.availableQty} value={`${p.quantity} ${p.unit}`} />
          <InfoRow label={S.category} value={p.category?.name ?? '—'} />
          {isOwner && <InfoRow label={S.price} value={`${p.price.toFixed(2)} ${S.currency}`} />}
          <InfoRow label={S.minQuantity} value={String(p.min_quantity)} />
          <InfoRow label={S.barcode} value={p.barcode ?? '—'} />
          {p.expiry_date && <InfoRow label={S.expiryDate} value={p.expiry_date} />}
        </View>
      </Card>

      <View style={styles.actions}>
        <Button
          title={S.stockIn}
          color={colors.stockIn}
          style={{ flex: 1 }}
          onPress={() => navigation.navigate('StockOperation', { type: 'in', productId: p.id })}
        />
        <Button
          title={S.stockOut}
          color={colors.stockOut}
          style={{ flex: 1 }}
          onPress={() => navigation.navigate('StockOperation', { type: 'out', productId: p.id })}
        />
      </View>

      {isOwner && (
        <View style={styles.actions}>
          <Button
            title={S.editProduct}
            style={{ flex: 1 }}
            onPress={() => navigation.navigate('ProductForm', { productId: p.id })}
          />
          <Button
            title={S.delete}
            color={colors.danger}
            style={{ flex: 1 }}
            loading={deleteProduct.isPending}
            onPress={onDelete}
          />
        </View>
      )}

      <View>
        <AppText bold size={17} style={{ marginBottom: spacing.sm }}>
          {S.recentMovements}
        </AppText>
        {(movements.data ?? []).map((m) => (
          <MovementRow key={m.id} movement={m} />
        ))}
        {movements.data?.length === 0 && <AppText muted>{S.empty}</AppText>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  actions: { flexDirection: 'row-reverse', gap: spacing.md },
  infoRow: {
    flexDirection: 'row-reverse',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});

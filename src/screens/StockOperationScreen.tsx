import React, { useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, Button, Card, EmptyState, Input } from '@/components/ui';
import { findProductByBarcode, usePerformMovement, useProducts } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { colors, spacing, radius } from '@/theme';
import type { Product } from '@/types/db';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'StockOperation'>;

export default function StockOperationScreen({ route, navigation }: Props) {
  const { type, productId, scannedBarcode } = route.params;
  const isIn = type === 'in';
  const accent = isIn ? colors.stockIn : colors.stockOut;

  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState('');
  const [note, setNote] = useState('');

  const products = useProducts(search);
  const perform = usePerformMovement();

  useEffect(() => {
    navigation.setOptions({ title: isIn ? S.stockIn : S.stockOut });
  }, [navigation, isIn]);

  // اختيار مسبق للصنف القادم من شاشة التفاصيل
  useEffect(() => {
    if (productId && products.data && !selected) {
      const p = products.data.find((x) => x.id === productId);
      if (p) setSelected(p);
    }
  }, [productId, products.data, selected]);

  // نتيجة مسح الباركود
  useEffect(() => {
    if (!scannedBarcode) return;
    findProductByBarcode(scannedBarcode).then((p) => {
      if (p) setSelected(p);
      else Alert.alert(S.error, S.productNotFoundBarcode);
    });
  }, [scannedBarcode]);

  const onConfirm = () => {
    const qty = parseFloat(quantity);
    if (!selected) return;
    if (!qty || qty <= 0) {
      Alert.alert(S.error, S.qtyInvalid);
      return;
    }
    perform.mutate(
      { productId: selected.id, type, quantity: qty, note },
      {
        onSuccess: () => {
          Alert.alert(S.operationDone);
          navigation.goBack();
        },
        onError: (e) => Alert.alert(S.error, e.message),
      }
    );
  };

  return (
    <View style={styles.container}>
      {!selected ? (
        <View style={{ flex: 1, padding: spacing.lg }}>
          <View style={{ flexDirection: 'row-reverse', gap: spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Input placeholder={S.search} value={search} onChangeText={setSearch} />
            </View>
            <Button
              title={S.scanBarcode}
              color={accent}
              style={{ paddingHorizontal: spacing.md, marginBottom: spacing.md }}
              onPress={() => navigation.navigate('Scanner', { returnTo: 'StockOperation' })}
            />
          </View>
          <AppText muted size={13} style={{ marginBottom: spacing.sm }}>
            {S.selectProduct}
          </AppText>
          <FlatList
            data={products.data ?? []}
            keyExtractor={(p) => p.id}
            ListEmptyComponent={<EmptyState />}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.item} onPress={() => setSelected(item)}>
                <AppText bold>{item.name}</AppText>
                <AppText muted size={13}>
                  {S.availableQty}: {item.quantity} {item.unit}
                </AppText>
              </TouchableOpacity>
            )}
          />
        </View>
      ) : (
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <Card style={{ borderColor: accent }}>
            <AppText bold size={18}>
              {selected.name}
            </AppText>
            <AppText muted>
              {S.availableQty}: {selected.quantity} {selected.unit}
            </AppText>
            <TouchableOpacity onPress={() => setSelected(null)}>
              <AppText size={13} style={{ color: colors.primary, marginTop: spacing.sm }}>
                {S.selectProduct} ↺
              </AppText>
            </TouchableOpacity>
          </Card>

          <Input
            label={`${S.qtyPlaceholder} (${selected.unit})`}
            value={quantity}
            onChangeText={setQuantity}
            keyboardType="decimal-pad"
            textAlign="left"
            autoFocus
          />
          <Input label={S.optionalNote} value={note} onChangeText={setNote} />

          <Button
            title={`${S.confirm} — ${isIn ? S.typeIn : S.typeOut}`}
            color={accent}
            loading={perform.isPending}
            onPress={onConfirm}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  item: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
});

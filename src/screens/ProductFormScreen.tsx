import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, Button, Chip, Input, Loading } from '@/components/ui';
import { useCategories, useProduct, useSaveProduct, useWarehouses } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { colors, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'ProductForm'>;

export default function ProductFormScreen({ route, navigation }: Props) {
  const productId = route.params?.productId;
  const scannedBarcode = route.params?.scannedBarcode;
  const existing = useProduct(productId);
  const categories = useCategories();
  const warehouses = useWarehouses();
  const save = useSaveProduct();

  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [unit, setUnit] = useState('قطعة');
  const [price, setPrice] = useState('0');
  const [minQuantity, setMinQuantity] = useState('0');
  const [barcode, setBarcode] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  useEffect(() => {
    const p = existing.data;
    if (productId && p) {
      setName(p.name);
      setCategoryId(p.category_id);
      setUnit(p.unit);
      setPrice(String(p.price));
      setMinQuantity(String(p.min_quantity));
      setBarcode(p.barcode ?? '');
      setExpiryDate(p.expiry_date ?? '');
      setImageUrl(p.image_url ?? '');
    }
  }, [productId, existing.data]);

  useEffect(() => {
    if (scannedBarcode) setBarcode(scannedBarcode);
  }, [scannedBarcode]);

  if (productId && existing.isLoading) return <Loading />;

  const onSave = () => {
    if (!name.trim()) {
      Alert.alert(S.error, S.nameRequired);
      return;
    }
    save.mutate(
      {
        id: productId,
        name: name.trim(),
        category_id: categoryId,
        warehouse_id: warehouses.data?.[0]?.id ?? null,
        unit: unit.trim() || 'قطعة',
        barcode: barcode.trim() || null,
        price: Math.max(0, parseFloat(price) || 0),
        min_quantity: Math.max(0, parseFloat(minQuantity) || 0),
        expiry_date: expiryDate.trim() || null,
        image_url: imageUrl.trim() || null,
      },
      {
        onSuccess: () => {
          Alert.alert(S.productSaved);
          navigation.goBack();
        },
        onError: (e) => Alert.alert(S.error, e.message),
      }
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg }}>
      <Input label={S.productName} value={name} onChangeText={setName} />

      <AppText muted size={13} style={{ marginBottom: spacing.xs }}>
        {S.category}
      </AppText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
        {(categories.data ?? []).map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            selected={categoryId === c.id}
            onPress={() => setCategoryId(categoryId === c.id ? null : c.id)}
          />
        ))}
      </ScrollView>

      <Input label={S.unit} value={unit} onChangeText={setUnit} />
      <Input label={S.price} value={price} onChangeText={setPrice} keyboardType="decimal-pad" textAlign="left" />
      <Input
        label={S.minQuantity}
        value={minQuantity}
        onChangeText={setMinQuantity}
        keyboardType="decimal-pad"
        textAlign="left"
      />

      <View style={{ flexDirection: 'row-reverse', gap: spacing.sm, alignItems: 'flex-end' }}>
        <View style={{ flex: 1 }}>
          <Input label={S.barcode} value={barcode} onChangeText={setBarcode} textAlign="left" />
        </View>
        <Button
          title={S.scanBarcode}
          style={{ marginBottom: spacing.md, paddingHorizontal: spacing.md }}
          onPress={() => navigation.navigate('Scanner', { returnTo: 'ProductForm' })}
        />
      </View>

      <Input
        label={S.expiryDate}
        value={expiryDate}
        onChangeText={setExpiryDate}
        placeholder="2026-12-31"
        textAlign="left"
      />
      <Input label={S.imageUrl} value={imageUrl} onChangeText={setImageUrl} textAlign="left" />

      <Button title={S.save} onPress={onSave} loading={save.isPending} style={{ marginTop: spacing.md }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
});

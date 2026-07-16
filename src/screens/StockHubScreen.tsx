import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppText } from '@/components/ui';
import { S } from '@/lib/strings';
import { colors, spacing, radius } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

// شاشة اختيار العملية: أزرار كبيرة تناسب الاستخدام السريع في المستودع
export default function StockHubScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <View style={styles.container}>
      <AppText muted style={{ textAlign: 'center', marginBottom: spacing.xl }}>
        {S.chooseOperation}
      </AppText>

      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.bigButton, { backgroundColor: colors.stockIn }]}
        onPress={() => navigation.navigate('StockOperation', { type: 'in' })}
      >
        <AppText bold size={26} style={styles.bigButtonText}>
          ⬇️ {S.stockIn}
        </AppText>
      </TouchableOpacity>

      <TouchableOpacity
        activeOpacity={0.85}
        style={[styles.bigButton, { backgroundColor: colors.stockOut }]}
        onPress={() => navigation.navigate('StockOperation', { type: 'out' })}
      >
        <AppText bold size={26} style={styles.bigButtonText}>
          ⬆️ {S.stockOut}
        </AppText>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.lg,
  },
  bigButton: {
    borderRadius: radius.lg,
    paddingVertical: 40,
    alignItems: 'center',
  },
  bigButtonText: {
    color: colors.white,
    textAlign: 'center',
  },
});

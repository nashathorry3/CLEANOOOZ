import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui';
import { colors, spacing, radius } from '@/theme';

export function StatCard({
  label,
  value,
  color = colors.primary,
}: {
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <View style={styles.card}>
      <AppText bold size={22} style={{ color }}>
        {value}
      </AppText>
      <AppText muted size={13}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: 2,
  },
});

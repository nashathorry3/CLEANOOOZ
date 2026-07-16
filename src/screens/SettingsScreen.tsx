import React from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppText, Badge, Button, Card } from '@/components/ui';
import { useWarehouses } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

export default function SettingsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const profile = useAuthStore((s) => s.profile);
  const signOut = useAuthStore((s) => s.signOut);
  const warehouses = useWarehouses();
  const isOwner = profile?.role === 'owner';

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
      <Card>
        <AppText bold size={17} style={{ marginBottom: spacing.sm }}>
          {S.myAccount}
        </AppText>
        <AppText size={15}>{profile?.full_name}</AppText>
        <View style={{ marginTop: spacing.sm }}>
          <Badge
            text={isOwner ? S.roleOwner : S.roleWorker}
            color={colors.primary}
            bg={colors.primaryLight}
          />
        </View>
      </Card>

      {isOwner && (
        <Card>
          <TouchableOpacity onPress={() => navigation.navigate('Workers')} style={styles.link}>
            <AppText bold size={16}>
              👷 {S.workers}
            </AppText>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => navigation.navigate('Reports')} style={styles.link}>
            <AppText bold size={16}>
              📊 {S.reports}
            </AppText>
          </TouchableOpacity>
        </Card>
      )}

      {isOwner && (
        <Card>
          <AppText bold size={17} style={{ marginBottom: spacing.sm }}>
            {S.warehousesTitle}
          </AppText>
          {(warehouses.data ?? []).map((w) => (
            <View key={w.id} style={styles.link}>
              <AppText size={15}>🏬 {w.name}</AppText>
              {w.location ? (
                <AppText muted size={13}>
                  {w.location}
                </AppText>
              ) : null}
            </View>
          ))}
        </Card>
      )}

      <Button title={S.signOut} color={colors.danger} onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  link: {
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
});

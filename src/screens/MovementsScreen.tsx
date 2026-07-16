import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { Chip, EmptyState, Loading } from '@/components/ui';
import { MovementRow } from '@/components/MovementRow';
import { useMovements } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { colors, spacing } from '@/theme';
import type { MovementType } from '@/types/db';

export default function MovementsScreen() {
  const [type, setType] = useState<MovementType | null>(null);
  const movements = useMovements({ type }, 200);

  return (
    <View style={styles.container}>
      <View style={styles.filters}>
        <Chip label={S.all} selected={type === null} onPress={() => setType(null)} />
        <Chip label={S.typeIn} selected={type === 'in'} onPress={() => setType('in')} />
        <Chip label={S.typeOut} selected={type === 'out'} onPress={() => setType('out')} />
      </View>
      {movements.isLoading ? (
        <Loading />
      ) : (
        <FlatList
          data={movements.data ?? []}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: spacing.lg, paddingTop: 0 }}
          ListEmptyComponent={<EmptyState />}
          refreshing={movements.isRefetching}
          onRefresh={() => movements.refetch()}
          renderItem={({ item }) => <MovementRow movement={item} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  filters: {
    flexDirection: 'row-reverse',
    padding: spacing.lg,
  },
});

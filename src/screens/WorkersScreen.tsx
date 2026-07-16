import React, { useState } from 'react';
import { Alert, FlatList, StyleSheet, Switch, View } from 'react-native';
import { AppText, Badge, Button, Card, EmptyState, Input, Loading } from '@/components/ui';
import { useCreateWorker, useToggleWorker, useWorkers } from '@/hooks/queries';
import { S } from '@/lib/strings';
import { colors, spacing } from '@/theme';

export default function WorkersScreen() {
  const workers = useWorkers();
  const toggle = useToggleWorker();
  const createWorker = useCreateWorker();

  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const onCreate = () => {
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      Alert.alert(S.error, S.workerCreateHint);
      return;
    }
    createWorker.mutate(
      { full_name: fullName.trim(), email: email.trim(), password },
      {
        onSuccess: () => {
          Alert.alert(S.workerCreated);
          setShowForm(false);
          setFullName('');
          setEmail('');
          setPassword('');
        },
        onError: (e) => Alert.alert(S.error, `${e.message}\n\n${S.workerCreateHint}`),
      }
    );
  };

  if (workers.isLoading) return <Loading />;

  return (
    <View style={styles.container}>
      <FlatList
        data={workers.data ?? []}
        keyExtractor={(w) => w.id}
        contentContainerStyle={{ padding: spacing.lg }}
        ListEmptyComponent={<EmptyState />}
        ListHeaderComponent={
          <View style={{ marginBottom: spacing.lg }}>
            {showForm ? (
              <Card>
                <Input label={S.workerName} value={fullName} onChangeText={setFullName} />
                <Input
                  label={S.email}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  textAlign="left"
                />
                <Input label={S.password} value={password} onChangeText={setPassword} secureTextEntry textAlign="left" />
                <View style={{ flexDirection: 'row-reverse', gap: spacing.sm }}>
                  <Button
                    title={S.save}
                    style={{ flex: 1 }}
                    loading={createWorker.isPending}
                    onPress={onCreate}
                  />
                  <Button
                    title={S.cancel}
                    color={colors.textMuted}
                    style={{ flex: 1 }}
                    onPress={() => setShowForm(false)}
                  />
                </View>
              </Card>
            ) : (
              <Button title={`+ ${S.addWorker}`} onPress={() => setShowForm(true)} />
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: spacing.md }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <AppText bold size={16}>
                  {item.full_name}
                </AppText>
                <Badge
                  text={item.is_active ? S.active : S.disabled}
                  color={item.is_active ? colors.stockIn : colors.stockOut}
                  bg={item.is_active ? colors.stockInBg : colors.stockOutBg}
                />
              </View>
              <Switch
                value={item.is_active}
                trackColor={{ true: colors.stockIn }}
                onValueChange={(value) =>
                  toggle.mutate(
                    { id: item.id, is_active: value },
                    { onError: (e) => Alert.alert(S.error, e.message) }
                  )
                }
              />
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  row: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: spacing.md,
  },
});

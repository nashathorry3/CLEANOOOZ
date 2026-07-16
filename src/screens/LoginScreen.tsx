import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import { AppText, Button, Input } from '@/components/ui';
import { S } from '@/lib/strings';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing } from '@/theme';

export default function LoginScreen() {
  const signIn = useAuthStore((s) => s.signIn);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    if (!email.trim() || !password) return;
    setLoading(true);
    const error = await signIn(email.trim(), password);
    setLoading(false);
    if (error) Alert.alert(S.error, error);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.box}>
        <AppText bold size={32} style={{ color: colors.primary, textAlign: 'center' }}>
          {S.appName}
        </AppText>
        <AppText muted style={{ textAlign: 'center', marginBottom: spacing.xl }}>
          {S.login}
        </AppText>
        <Input
          label={S.email}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          textAlign="left"
        />
        <Input
          label={S.password}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textAlign="left"
        />
        <Button title={S.login} onPress={onLogin} loading={loading} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.xl,
  },
  box: {
    gap: spacing.xs,
  },
});

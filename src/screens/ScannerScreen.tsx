import React, { useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { CommonActions } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppText, Button } from '@/components/ui';
import { S } from '@/lib/strings';
import { colors, spacing } from '@/theme';
import type { RootStackParamList } from '@/navigation/types';

type Props = NativeStackScreenProps<RootStackParamList, 'Scanner'>;

export default function ScannerScreen({ route, navigation }: Props) {
  const { returnTo } = route.params;
  const [permission, requestPermission] = useCameraPermissions();
  const scanned = useRef(false);

  if (!permission?.granted) {
    return (
      <View style={styles.center}>
        <AppText style={{ marginBottom: spacing.lg, textAlign: 'center' }}>
          {S.cameraPermission}
        </AppText>
        <Button title={S.grantPermission} onPress={requestPermission} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <CameraView
        style={StyleSheet.absoluteFill}
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'code128', 'code39', 'upc_a', 'upc_e', 'qr'],
        }}
        onBarcodeScanned={({ data }) => {
          if (scanned.current || !data) return;
          scanned.current = true;
          // العودة للشاشة السابقة مع الباركود الممسوح (دمج البارامترات)
          navigation.dispatch(
            CommonActions.navigate({
              name: returnTo,
              params: { scannedBarcode: data },
              merge: true,
            })
          );
        }}
      />
      <View style={styles.overlay}>
        <View style={styles.frame} />
        <AppText bold style={{ color: colors.white, textAlign: 'center', marginTop: spacing.lg }}>
          {S.scanBarcode}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: {
    width: 260,
    height: 180,
    borderWidth: 3,
    borderColor: colors.white,
    borderRadius: 16,
  },
});

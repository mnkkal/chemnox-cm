import { useState } from 'react';
import { Text, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { AppButton, Card, Field, LoadingBlock, Screen } from '../components/ui';
import { colors } from '../theme/theme';

export function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState('');
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const lookup = useQuery({ queryKey: ['gtin', code], queryFn: () => api.lookupGtin(code), enabled: code.trim().length > 0 });

  return (
    <Screen edges={['left', 'right']} title="GTIN Scanner" subtitle="Scan product QR/barcode or enter the code manually.">
      <Field label="Manual code" value={code} onChangeText={setCode} autoCapitalize="characters" />
      <AppButton label={cameraEnabled ? 'Hide camera' : 'Open camera'} onPress={async () => {
        if (!permission?.granted) {
          const next = await requestPermission();
          if (!next.granted) return;
        }
        setCameraEnabled((value) => !value);
      }} variant="secondary" />
      {cameraEnabled && permission?.granted ? (
        <View style={{ height: 280, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: colors.line }}>
          <CameraView
            style={{ flex: 1 }}
            barcodeScannerSettings={{ barcodeTypes: ['qr', 'ean13', 'ean8', 'code128'] }}
            onBarcodeScanned={({ data }) => {
              setCode(data);
              setCameraEnabled(false);
            }}
          />
        </View>
      ) : null}
      {lookup.isLoading ? <LoadingBlock label="Looking up product..." /> : null}
      {lookup.data ? (
        <Card>
          <Text style={{ color: lookup.data.found ? colors.success : colors.danger, fontWeight: '900' }}>{lookup.data.found ? 'Found' : 'Not found'}</Text>
          {lookup.data.product ? (
            <>
              <Text style={{ color: colors.ink, fontSize: 18, fontWeight: '900' }}>{lookup.data.product.name}</Text>
              <Text style={{ color: colors.muted }}>SKU/GTIN: {lookup.data.product.sku ?? lookup.data.gtin}</Text>
              <Text style={{ color: colors.ink, fontWeight: '800' }}>₹{lookup.data.product.price ?? 0}</Text>
            </>
          ) : <Text style={{ color: colors.muted }}>{lookup.data.message ?? 'Try another code'}</Text>}
        </Card>
      ) : null}
    </Screen>
  );
}

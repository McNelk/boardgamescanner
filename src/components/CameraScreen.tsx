import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type OcrLine, readLines } from '../ocr';
import { colors } from '../theme';
import { Btn, Screen } from './ui';

export function CameraScreen({ onBarcode, onPhoto }: {
  onBarcode: (code: string) => void;
  onPhoto: (lines: OcrLine[]) => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const locked = useRef(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  async function takePhoto() {
    if (!cameraRef.current || reading) return;
    locked.current = true; // ignore barcodes while taking the photo
    setReading(true);
    setError(null);
    let stage = 'taking the photo';
    try {
      const pic = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (!pic?.uri) throw new Error('the camera returned no image');
      stage = 'reading the text';
      const lines = await readLines(pic.uri);
      onPhoto(lines);
    } catch (e) {
      locked.current = false;
      setReading(false);
      const msg = e instanceof Error ? e.message : String(e);
      setError(`Could not read the photo while ${stage}: ${msg}`);
    }
  }

  if (!permission) return <Screen />;

  if (!permission.granted) {
    return (
      <Screen style={s.center}>
        <Text style={s.title}>Camera access needed</Text>
        <Text style={s.muted}>The camera is used to scan barcodes and read box titles.</Text>
        <Btn title="Allow camera" onPress={requestPermission} />
      </Screen>
    );
  }

  return (
    <View style={s.root}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="back"
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
        onBarcodeScanned={({ data }) => {
          if (locked.current) return;
          locked.current = true;
          onBarcode(data);
        }}
      />
      <View pointerEvents="none" style={s.frameWrap}>
        <View style={s.frame}>
          <View style={[s.corner, s.tl]} />
          <View style={[s.corner, s.tr]} />
          <View style={[s.corner, s.bl]} />
          <View style={[s.corner, s.br]} />
        </View>
        <Text style={s.hint}>Hold the barcode inside the frame</Text>
      </View>
      <View style={[s.bottom, { paddingBottom: insets.bottom + 20 }]}>
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Btn title="No barcode? Photo of the box front" kind="ghost" busy={reading} onPress={takePhoto} />
      </View>
    </View>
  );
}

const C = 30;
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  center: { justifyContent: 'center', paddingHorizontal: 24, gap: 14 },
  title: { color: colors.text, fontSize: 22, fontWeight: '800' },
  muted: { color: colors.muted, fontSize: 15 },
  frameWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 18 },
  frame: { width: '78%', height: 170 },
  corner: { position: 'absolute', width: C, height: C, borderColor: colors.accent },
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 14 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 14 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 14 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 14 },
  hint: { color: '#fff', fontSize: 15, textShadowColor: '#000', textShadowRadius: 6 },
  bottom: { position: 'absolute', left: 20, right: 20, bottom: 0, gap: 10 },
  error: { color: '#fff', backgroundColor: 'rgba(0,0,0,0.6)', padding: 8, borderRadius: 8, textAlign: 'center' },
});
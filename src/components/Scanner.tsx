import { useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import type { Game } from '../api';
import type { OcrLine } from '../ocr';
import { colors } from '../theme';
import { BarcodeResults } from './BarcodeResults';
import { CameraScreen } from './CameraScreen';
import { GameDetail } from './GameDetail';
import { PhotoResults } from './PhotoResults';

type Route =
  | { name: 'camera' }
  | { name: 'barcode'; code: string }
  | { name: 'photo'; lines: OcrLine[] };

export default function Scanner() {
  const [route, setRoute] = useState<Route>({ name: 'camera' });
  const [detail, setDetail] = useState<Game | null>(null);

  // Android back button: close detail, then return to the camera
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (detail) {
        setDetail(null);
        return true;
      }
      if (route.name !== 'camera') {
        setRoute({ name: 'camera' });
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [detail, route]);

  const toCamera = () => setRoute({ name: 'camera' });

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      {route.name === 'camera' ? (
        <CameraScreen
          onBarcode={(code) => setRoute({ name: 'barcode', code })}
          onPhoto={(lines) => setRoute({ name: 'photo', lines })}
        />
      ) : null}
      {route.name === 'barcode' ? (
        <BarcodeResults code={route.code} onBack={toCamera} onOpen={setDetail} />
      ) : null}
      {route.name === 'photo' ? (
        <PhotoResults lines={route.lines} onBack={toCamera} onOpen={setDetail} />
      ) : null}
      {detail ? <GameDetail game={detail} onClose={() => setDetail(null)} /> : null}
    </View>
  );
}
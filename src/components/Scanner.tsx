import { CameraView, useCameraPermissions } from 'expo-camera';
import { useState } from 'react';
import { ActivityIndicator, Button, Linking, StyleSheet, Text, TextInput, View } from 'react-native';
import { APP_KEY, PROXY_URL } from '../config';

type Candidate = { id: number; name: string; year: number | null; url: string };
type LookupResult = {
  ean: string;
  status: 'ok' | 'unknown_barcode' | 'lookup_failed';
  rawName?: string;
  cleanName?: string;
  candidates?: Candidate[];
  searchUrl?: string;
};

const bggSearchUrl = (q: string) =>
  'https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=' +
  encodeURIComponent(q);

export default function Scanner() {
  const [permission, requestPermission] = useCameraPermissions();
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState('');

  async function lookup(ean: string) {
    setCode(ean);
    setLoading(true);
    setResult(null);
    setError(null);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const r = await fetch(`${PROXY_URL}/lookup?ean=${encodeURIComponent(ean)}`, {
        headers: { 'x-app-key': APP_KEY },
        signal: controller.signal,
      });
      const data = await r.json();
      if (!r.ok) setError(data.error ?? `Error ${r.status}`);
      else setResult(data);
    } catch {
      setError('Could not reach the server (timeout). Check Wi-Fi, IP and firewall.');
    } finally {
      clearTimeout(timer);
      setLoading(false);
    }
  }

  function reset() {
    setCode(null);
    setResult(null);
    setError(null);
    setManual('');
  }

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>Camera access is needed to scan barcodes.</Text>
        <Button title="Allow camera" onPress={requestPermission} />
      </View>
    );
  }

  if (!code) {
    return (
      <View style={styles.container}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={({ data }) => lookup(data)}
        />
        <View style={styles.panel}>
          <Text style={styles.text}>Point the camera at a barcode</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.result}>
      <Text style={styles.small}>Barcode {code}</Text>

      {loading && <ActivityIndicator size="large" color="#fff" />}
      {error && <Text style={styles.text}>{error}</Text>}

      {result?.status === 'unknown_barcode' && (
        <Text style={styles.text}>This barcode is not in the database.</Text>
      )}
      {result?.status === 'lookup_failed' && (
        <Text style={styles.text}>The lookup service failed. Try again later.</Text>
      )}

      {result?.status === 'ok' && (
        <>
          <Text style={styles.title}>{result.cleanName}</Text>
          <Text style={styles.small}>Product name: {result.rawName}</Text>
          {result.candidates && result.candidates.length > 0 ? (
            result.candidates.slice(0, 3).map((c) => (
              <Button
                key={c.id}
                title={`${c.name}${c.year ? ` (${c.year})` : ''}`}
                onPress={() => Linking.openURL(c.url)}
              />
            ))
          ) : (
            <Button
              title="Search on BoardGameGeek"
              onPress={() =>
                Linking.openURL(result.searchUrl ?? bggSearchUrl(result.cleanName ?? ''))
              }
            />
          )}
        </>
      )}

      {!loading && (
        <>
          <Text style={styles.small}>Not the right game? Search by name:</Text>
          <TextInput
            style={styles.input}
            value={manual}
            onChangeText={setManual}
            placeholder="Game name"
            placeholderTextColor="#888"
          />
          <Button
            title="Search on BoardGameGeek"
            disabled={!manual.trim()}
            onPress={() => Linking.openURL(bggSearchUrl(manual.trim()))}
          />
        </>
      )}

      <Button title="Scan again" onPress={reset} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24 },
  panel: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center' },
  result: { flex: 1, backgroundColor: '#111', padding: 24, paddingTop: 64, gap: 12 },
  text: { color: '#fff', fontSize: 16 },
  small: { color: '#aaa', fontSize: 13 },
  title: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  input: { backgroundColor: '#222', color: '#fff', padding: 10, borderRadius: 6 },
});
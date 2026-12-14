import { CameraView, useCameraPermissions } from 'expo-camera';
import { useRef, useState } from 'react';
import { ActivityIndicator, Button, Image, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { APP_KEY, PROXY_URL } from '../config';
import { type OcrLine, readLines, titleLines } from '../ocr';

type Candidate = { id: number; name: string; year: number | null; url: string };
type LookupResult = {
  ean: string;
  status: 'ok' | 'unknown_barcode' | 'lookup_failed';
  rawName?: string;
  cleanName?: string;
  bggStatus?: string;
  candidates?: Candidate[];
  searchUrl?: string;
};
type SearchResult = { query: string; bggStatus: string; candidates: Candidate[]; searchUrl: string };

const bggSearchUrl = (q: string) =>
  'https://boardgamegeek.com/geeksearch.php?action=search&objecttype=boardgame&q=' +
  encodeURIComponent(q);

const textFor = (choices: OcrLine[], selected: number[]) =>
  choices.filter((_, i) => selected.includes(i)).map((l) => l.text).join(' ');

async function api<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  try {
    const r = await fetch(`${PROXY_URL}${path}`, {
      headers: { 'x-app-key': APP_KEY },
      signal: controller.signal,
    });
    const data = await r.json();
    if (!r.ok) throw new Error(data.error ?? `Error ${r.status}`);
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

const errText = (e: unknown) =>
  e instanceof Error && e.name === 'AbortError'
    ? 'The server did not answer in time. Check your connection.'
    : e instanceof Error
      ? `Request failed: ${e.message}`
      : 'Request failed.';

function Candidates({ list }: { list: Candidate[] }) {
  return (
    <>
      {list.slice(0, 5).map((c) => (
        <Button
          key={c.id}
          title={`${c.name}${c.year ? ` (${c.year})` : ''}`}
          onPress={() => Linking.openURL(c.url)}
        />
      ))}
    </>
  );
}

function PoweredByBgg() {
  return (
    <Pressable onPress={() => Linking.openURL('https://boardgamegeek.com')}>
      <Image
        source={require('../../assets/powered-by-bgg.png')}
        style={{ width: 160, height: 40 }}
        resizeMode="contain"
      />
    </Pressable>
  );
}

export default function Scanner() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const scanLock = useRef(false);
  const [screen, setScreen] = useState<'camera' | 'barcode' | 'photo'>('camera');
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState('');
  const [choices, setChoices] = useState<OcrLine[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [photoText, setPhotoText] = useState('');
  const [reading, setReading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [photoRes, setPhotoRes] = useState<SearchResult | null>(null);

  async function lookup(ean: string) {
    setScreen('barcode');
    setCode(ean);
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      setResult(await api<LookupResult>(`/lookup?ean=${encodeURIComponent(ean)}`));
    } catch (e) {
      setError(errText(e));
    } finally {
      setLoading(false);
    }
  }

  async function searchPhotoText() {
    const q = photoText.trim();
    if (!q) return;
    setSearching(true);
    setError(null);
    setPhotoRes(null);
    try {
      setPhotoRes(await api<SearchResult>(`/search?q=${encodeURIComponent(q)}`));
    } catch (e) {
      setError(errText(e));
    } finally {
      setSearching(false);
    }
  }

  async function readTitleFromPhoto() {
    if (!cameraRef.current || reading) return;
    setReading(true);
    setError(null);
    scanLock.current = true; // ignore barcodes while taking the photo
    try {
      const pic = await cameraRef.current.takePictureAsync({ quality: 0.7 });
      if (!pic?.uri) throw new Error('no photo');
      const lines = await readLines(pic.uri);
      const { choices: ch, preselected } = titleLines(lines);
      setChoices(ch);
      setSelected(preselected);
      setPhotoText(textFor(ch, preselected));
      setPhotoRes(null);
      setScreen('photo');
    } catch {
      scanLock.current = false;
      setError('Could not read the photo. Try again.');
    } finally {
      setReading(false);
    }
  }

  function toggleLine(i: number) {
    const next = selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i];
    setSelected(next);
    setPhotoText(textFor(choices, next));
    setPhotoRes(null);
  }

  function reset() {
    scanLock.current = false;
    setScreen('camera');
    setCode(null);
    setResult(null);
    setError(null);
    setManual('');
    setChoices([]);
    setSelected([]);
    setPhotoText('');
    setPhotoRes(null);
    setSearching(false);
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

  if (screen === 'camera') {
    return (
      <View style={styles.container}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={({ data }) => {
            if (scanLock.current) return;
            scanLock.current = true;
            lookup(data);
          }}
        />
        <View style={styles.panel}>
          <Text style={styles.text}>Point the camera at a barcode</Text>
          {error && <Text style={styles.text}>{error}</Text>}
          <Button
            title={reading ? 'Reading…' : 'No barcode? Photo of the box front'}
            disabled={reading}
            onPress={readTitleFromPhoto}
          />
        </View>
      </View>
    );
  }

  if (screen === 'photo') {
    return (
      <View style={styles.result}>
        {choices.length === 0 ? (
          <Text style={styles.text}>No text found. Try better light, or type the name.</Text>
        ) : (
          <>
            <Text style={styles.small}>Tap the lines that belong to the title:</Text>
            <View style={styles.chips}>
              {choices.map((l, i) => (
                <Pressable
                  key={`${i}-${l.text}`}
                  onPress={() => toggleLine(i)}
                  style={[styles.chip, selected.includes(i) && styles.chipOn]}
                >
                  <Text style={styles.chipText}>{l.text}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        <Text style={styles.small}>Search text (editable):</Text>
        <TextInput
          style={styles.input}
          value={photoText}
          onChangeText={(t) => {
            setPhotoText(t);
            setPhotoRes(null);
          }}
          placeholder="Game title"
          placeholderTextColor="#888"
        />
        <Button
          title={searching ? 'Searching…' : 'Find game'}
          disabled={!photoText.trim() || searching}
          onPress={searchPhotoText}
        />
        {searching && <ActivityIndicator color="#fff" />}
        {error && <Text style={styles.text}>{error}</Text>}

        {photoRes && photoRes.candidates.length > 0 && <Candidates list={photoRes.candidates} />}
        {photoRes && photoRes.candidates.length === 0 && (
          <Text style={styles.text}>No board game found for this text. Edit it and try again.</Text>
        )}
        {photoRes && photoRes.bggStatus !== 'ok' && (
          <Button
            title="Open BoardGameGeek search"
            onPress={() => Linking.openURL(photoRes.searchUrl)}
          />
        )}

        <PoweredByBgg />
        <Button title="Scan again" onPress={reset} />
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
            <Candidates list={result.candidates} />
          ) : result.bggStatus === 'ok' ? (
            <Text style={styles.text}>
              No board game found for this name. The barcode database may list a wrong product.
            </Text>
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

      <PoweredByBgg />
      <Button title="Scan again" onPress={reset} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12, padding: 24 },
  panel: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: 24, backgroundColor: 'rgba(0,0,0,0.7)', alignItems: 'center', gap: 8 },
  result: { flex: 1, backgroundColor: '#111', padding: 24, paddingTop: 64, gap: 12 },
  text: { color: '#fff', fontSize: 16 },
  small: { color: '#aaa', fontSize: 13 },
  title: { color: '#fff', fontSize: 28, fontWeight: 'bold' },
  input: { backgroundColor: '#222', color: '#fff', padding: 10, borderRadius: 6 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: '#222', borderColor: '#444', borderWidth: 1, borderRadius: 16, paddingVertical: 8, paddingHorizontal: 12 },
  chipOn: { backgroundColor: '#2a5bd7', borderColor: '#2a5bd7' },
  chipText: { color: '#fff', fontSize: 14 },
});
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { errorText, lookupBarcode, type Game, type LookupResult } from '../api';
import { colors } from '../theme';
import { useSearch } from '../useSearch';
import { GameList } from './GameCard';
import { SearchBlock } from './SearchBlock';
import { BackBar, Btn, PoweredByBgg, Screen } from './ui';

export function BarcodeResults({ code, onBack, onOpen }: {
  code: string;
  onBack: () => void;
  onOpen: (g: Game) => void;
}) {
  const [data, setData] = useState<LookupResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const search = useSearch();

  async function load() {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      setData(await lookupBarcode(code));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [code]);

  const candidates = data?.candidates ?? [];

  return (
    <Screen>
      <BackBar label="Scan again" onBack={onBack} right={`Barcode ${code}`} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {loading ? (
          <View style={s.center}>
            <ActivityIndicator color={colors.accent} size="large" />
            <Text style={s.muted}>Looking up barcode…</Text>
          </View>
        ) : null}

        {error ? (
          <>
            <Text style={s.error}>{error}</Text>
            <Btn title="Try again" kind="ghost" onPress={load} />
          </>
        ) : null}

        {data?.status === 'unknown_barcode' ? (
          <Text style={s.muted}>This barcode is not in the database. Search by name below.</Text>
        ) : null}
        {data?.status === 'lookup_failed' ? (
          <Text style={s.muted}>The lookup service failed. Try again later or search by name below.</Text>
        ) : null}

        {data?.status === 'ok' ? (
          <>
            <Text style={s.section}>Matches for this barcode</Text>
            {data.rawName ? (
              <Text style={s.muted} numberOfLines={2}>Product name: {data.rawName}</Text>
            ) : null}
            {candidates.length > 0 ? <GameList games={candidates} onOpen={onOpen} /> : null}
            {candidates.length === 0 && data.bggStatus === 'ok' ? (
              <Text style={s.muted}>
                No board game found for “{data.cleanName}”. The barcode database may list a different product.
              </Text>
            ) : null}
            {data.bggStatus !== 'ok' && data.searchUrl ? (
              <Btn title="Open BoardGameGeek search" kind="ghost" onPress={() => Linking.openURL(data.searchUrl!)} />
            ) : null}
          </>
        ) : null}

        {!loading ? (
          <SearchBlock
            title="Not the right game? Search by name"
            value={query}
            onChange={setQuery}
            search={search}
            onOpen={onOpen}
          />
        ) : null}

        <PoweredByBgg />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  center: { alignItems: 'center', gap: 12, paddingVertical: 40 },
  section: { color: colors.text, fontSize: 20, fontWeight: '800' },
  muted: { color: colors.muted, fontSize: 14 },
  error: { color: colors.danger, fontSize: 15 },
});
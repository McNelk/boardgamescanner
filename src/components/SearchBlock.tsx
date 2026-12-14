import { Linking, StyleSheet, Text, TextInput, View } from 'react-native';
import type { Game } from '../api';
import { colors } from '../theme';
import type { SearchState } from '../useSearch';
import { GameList } from './GameCard';
import { Btn } from './ui';

export function SearchBlock({ title, value, onChange, search, onOpen }: {
  title: string;
  value: string;
  onChange: (t: string) => void;
  search: SearchState;
  onOpen: (g: Game) => void;
}) {
  const res = search.res;
  return (
    <View style={s.wrap}>
      <Text style={s.title}>{title}</Text>
      <TextInput
        style={s.input}
        value={value}
        onChangeText={onChange}
        placeholder="Game name"
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        onSubmitEditing={() => search.run(value)}
      />
      <Btn title="Search" kind="ghost" busy={search.busy} disabled={!value.trim()} onPress={() => search.run(value)} />
      {search.error ? <Text style={s.error}>{search.error}</Text> : null}
      {res && res.candidates.length > 0 ? <GameList games={res.candidates} onOpen={onOpen} /> : null}
      {res && res.candidates.length === 0 && res.bggStatus === 'ok' ? (
        <Text style={s.muted}>No board game found for “{res.query}”.</Text>
      ) : null}
      {res && res.bggStatus !== 'ok' ? (
        <Btn title="Open BoardGameGeek search" kind="ghost" onPress={() => Linking.openURL(res.searchUrl)} />
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 12 },
  title: { color: colors.text, fontSize: 17, fontWeight: '700' },
  input: { backgroundColor: colors.card, color: colors.text, borderRadius: 14, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16 },
  error: { color: colors.danger, fontSize: 14 },
  muted: { color: colors.muted, fontSize: 14 },
});
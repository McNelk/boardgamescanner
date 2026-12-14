import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import type { Game } from '../api';
import { facts } from '../format';
import { colors } from '../theme';

export function GameCard({ game, onPress }: { game: Game; onPress: () => void }) {
  const line = facts(game).join(' · ');
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}>
      {game.thumbnail ? (
        <Image source={{ uri: game.thumbnail }} style={s.thumb} resizeMode="cover" />
      ) : (
        <View style={[s.thumb, s.noThumb]}>
          <Text style={s.noThumbText}>?</Text>
        </View>
      )}
      <View style={s.body}>
        <Text style={s.name} numberOfLines={2}>{game.name}</Text>
        {line ? <Text style={s.meta} numberOfLines={1}>{line}</Text> : null}
        <View style={s.row}>
          {game.rating ? <Text style={s.rating}>★ {game.rating.toFixed(1)}</Text> : null}
          {game.rank ? <Text style={s.meta}>Rank #{game.rank}</Text> : null}
        </View>
      </View>
      <Text style={s.chev}>›</Text>
    </Pressable>
  );
}

export function GameList({ games, onOpen }: { games: Game[]; onOpen: (g: Game) => void }) {
  return (
    <View style={{ gap: 10 }}>
      {games.map((g) => (
        <GameCard key={g.id} game={g} onPress={() => onOpen(g)} />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 16, padding: 10, borderWidth: 1, borderColor: colors.border },
  thumb: { width: 72, height: 72, borderRadius: 12, backgroundColor: colors.cardAlt },
  noThumb: { alignItems: 'center', justifyContent: 'center' },
  noThumbText: { color: colors.muted, fontSize: 24 },
  body: { flex: 1, gap: 3 },
  name: { color: colors.text, fontSize: 16, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rating: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  chev: { color: colors.muted, fontSize: 26, paddingRight: 4 },
});
import { Image, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Game } from '../api';
import { facts } from '../format';
import { colors } from '../theme';
import { BackBar, Btn, Chip, PoweredByBgg, Screen } from './ui';

export function GameDetail({ game, onClose }: { game: Game; onClose: () => void }) {
  const pic = game.image ?? game.thumbnail;
  return (
    <View style={StyleSheet.absoluteFill}>
      <Screen>
        <BackBar label="Back" onBack={onClose} />
        <ScrollView contentContainerStyle={s.content}>
          {pic ? <Image source={{ uri: pic }} style={s.image} resizeMode="contain" /> : null}
          <Text style={s.title}>{game.name}</Text>
          {game.designers && game.designers.length > 0 ? (
            <Text style={s.muted}>by {game.designers.join(', ')}</Text>
          ) : null}
          <View style={s.chips}>
            {facts(game).map((f) => (
              <Chip key={f} label={f} />
            ))}
          </View>
          {game.rating || game.rank ? (
            <View style={s.ratingRow}>
              {game.rating ? <Text style={s.rating}>★ {game.rating.toFixed(1)}</Text> : null}
              {game.rank ? <Text style={s.muted}>BGG rank #{game.rank}</Text> : null}
            </View>
          ) : null}
          {game.blurb ? <Text style={s.blurb}>{game.blurb}</Text> : null}
          <Btn title="Open on BoardGameGeek" onPress={() => Linking.openURL(game.url)} />
          <PoweredByBgg />
        </ScrollView>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  image: { width: '100%', height: 260, borderRadius: 16, backgroundColor: colors.card },
  title: { color: colors.text, fontSize: 26, fontWeight: '800' },
  muted: { color: colors.muted, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  rating: { color: colors.accent, fontSize: 20, fontWeight: '800' },
  blurb: { color: colors.text, fontSize: 15, lineHeight: 22, opacity: 0.9 },
});
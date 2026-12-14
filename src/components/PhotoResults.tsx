import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Game } from '../api';
import { type OcrLine, titleLines } from '../ocr';
import { colors } from '../theme';
import { useSearch } from '../useSearch';
import { SearchBlock } from './SearchBlock';
import { BackBar, PoweredByBgg, Screen } from './ui';

const textFor = (choices: OcrLine[], selected: number[]) =>
  choices.filter((_, i) => selected.includes(i)).map((l) => l.text).join(' ');

export function PhotoResults({ lines, onBack, onOpen }: {
  lines: OcrLine[];
  onBack: () => void;
  onOpen: (g: Game) => void;
}) {
  const { choices, preselected } = useMemo(() => titleLines(lines), [lines]);
  const [selected, setSelected] = useState<number[]>(preselected);
  const [text, setText] = useState(textFor(choices, preselected));
  const search = useSearch();

  // search automatically shortly after the text changes
  useEffect(() => {
    const t = setTimeout(() => search.run(text), 600);
    return () => clearTimeout(t);
  }, [text]);

  function toggle(i: number) {
    const next = selected.includes(i) ? selected.filter((x) => x !== i) : [...selected, i];
    setSelected(next);
    setText(textFor(choices, next));
  }

  return (
    <Screen>
      <BackBar label="Scan again" onBack={onBack} />
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        {choices.length === 0 ? (
          <Text style={s.muted}>No text found. Try again with better light, or type the name below.</Text>
        ) : (
          <>
            <Text style={s.section}>Which lines are the title?</Text>
            <Text style={s.muted}>Tap lines to add or remove them.</Text>
            <View style={s.chips}>
              {choices.map((l, i) => (
                <Pressable
                  key={`${i}-${l.text}`}
                  onPress={() => toggle(i)}
                  style={[s.chip, selected.includes(i) && s.chipOn]}
                >
                  <Text style={[s.chipText, selected.includes(i) && s.chipTextOn]}>{l.text}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}
        <SearchBlock title="Search text" value={text} onChange={setText} search={search} onOpen={onOpen} />
        <PoweredByBgg />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 14 },
  section: { color: colors.text, fontSize: 20, fontWeight: '800' },
  muted: { color: colors.muted, fontSize: 14 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 14 },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { color: colors.text, fontSize: 14 },
  chipTextOn: { color: colors.accentText, fontWeight: '700' },
});
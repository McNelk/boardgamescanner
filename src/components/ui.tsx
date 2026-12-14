import type { ReactNode } from 'react';
import {
    ActivityIndicator, Image, Linking, Pressable, StyleSheet, Text, View,
    type StyleProp, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../theme';

export function Screen({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        { flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 8 },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export function Btn({ title, onPress, kind = 'primary', disabled, busy }: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'ghost';
  disabled?: boolean;
  busy?: boolean;
}) {
  const primary = kind === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      style={({ pressed }) => [
        s.btn,
        primary ? s.btnPrimary : s.btnGhost,
        (disabled || busy) && s.btnDisabled,
        pressed && { opacity: 0.8 },
      ]}
    >
      {busy ? (
        <ActivityIndicator color={primary ? colors.accentText : colors.text} />
      ) : (
        <Text style={[s.btnText, { color: primary ? colors.accentText : colors.text }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Chip({ label }: { label: string }) {
  return (
    <View style={s.chip}>
      <Text style={s.chipText}>{label}</Text>
    </View>
  );
}

export function BackBar({ label, onBack, right }: { label: string; onBack: () => void; right?: string }) {
  return (
    <View style={s.backBar}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Text style={s.backText}>‹ {label}</Text>
      </Pressable>
      {right ? <Text style={s.backRight}>{right}</Text> : null}
    </View>
  );
}

export function PoweredByBgg() {
  return (
    <Pressable onPress={() => Linking.openURL('https://boardgamegeek.com')} style={s.logo}>
      <Image
        source={require('../../assets/powered-by-bgg.png')}
        style={{ width: 160, height: 40 }}
        resizeMode="contain"
      />
    </Pressable>
  );
}

const s = StyleSheet.create({
  btn: { minHeight: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  btnPrimary: { backgroundColor: colors.accent },
  btnGhost: { backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border },
  btnDisabled: { opacity: 0.5 },
  btnText: { fontSize: 16, fontWeight: '600' },
  chip: { backgroundColor: colors.cardAlt, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: colors.border },
  chipText: { color: colors.text, fontSize: 13 },
  backBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 8 },
  backText: { color: colors.accent, fontSize: 17, fontWeight: '600' },
  backRight: { color: colors.muted, fontSize: 13 },
  logo: { alignSelf: 'center', marginTop: 16 },
});
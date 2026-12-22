import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useApp } from '../state/AppState';
import { C, F, SHAPE, text } from './theme';

const ICONS = {
  pause: 'M7 4h4v16H7z M14 4h4v16h-4z',
  back: 'M15 4 L7 12 L15 20',
  gear: 'M4 7h10 M18 7h2 M4 17h2 M10 17h10 M16 4.5v5 M8 14.5v5',
  play: 'M7 4 L20 12 L7 20 Z',
  check: 'M4 12 L10 18 L20 6',
};
export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 24, color = C.ink }: { name: IconName; size?: number; color?: string }) {
  const solid = name === 'pause' || name === 'play';
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={ICONS[name]} fill={solid ? color : 'none'} stroke={color} strokeWidth={solid ? 1.5 : 3.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

const KINDS = {
  primary: { face: C.primary, rim: C.primaryEdge, label: C.onPrimary },
  action: { face: C.accent, rim: C.accentEdge, label: C.onAccent },
  /** For use on a card, where plain would blend in. */
  soft: { face: C.paperDim, rim: C.line, label: C.ink },
  plain: { face: C.paper, rim: C.line, label: C.ink },
};

/** A leaf-shaped button with a vein. It dips and tilts a little when pressed. Labels never wrap: they shrink to fit. */
export function Button({ label, detail, onPress, kind = 'plain', big, disabled, style, children }: {
  label: string; detail?: string; onPress: () => void; kind?: keyof typeof KINDS; big?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; children?: React.ReactNode;
}) {
  const { play, tapHaptic } = useApp();
  const k = KINDS[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${label}, ${detail}` : label} accessibilityState={{ disabled: !!disabled }}
      disabled={disabled} onPressIn={tapHaptic} onPress={() => { play('tap'); onPress(); }} style={[{ opacity: disabled ? 0.45 : 1 }, style]}>
      {({ pressed }) => (
        <View style={[s.face, { backgroundColor: k.face, borderColor: k.rim, minHeight: big ? 70 : 52 }, pressed && { transform: [{ scale: 0.96 }, { rotate: '-1deg' }] }]}>
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%" viewBox="0 0 200 60" preserveAspectRatio="none">
              <Path d="M-4 64 Q90 40 206 -6 M60 49 Q84 50 100 62 M104 36 Q134 40 152 58 M84 42 Q86 20 104 -4 M130 26 Q134 12 146 -4" stroke={k.label} strokeOpacity={0.1} strokeWidth={2.5} fill="none" />
            </Svg>
          </View>
          {children}
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontSize: big ? 28 : children ? 15 : 19, color: k.label }}>{label}</Text>
          {detail ? <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} maxFontSizeMultiplier={1.2} style={{ fontFamily: F.bold, fontSize: 13, color: k.label }}>{detail}</Text> : null}
        </View>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const { play, tapHaptic } = useApp();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={8} onPressIn={tapHaptic} onPress={() => { play('tap'); onPress(); }}
      style={({ pressed }) => [s.icon, pressed && { transform: [{ scale: 0.92 }] }]}>
      <Icon name={icon} />
    </Pressable>
  );
}

export const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[s.card, style]}>{children}</View>;

export function Bar({ value, target, color, track }: { value: number; target: number; color?: string; track?: string }) {
  const done = value >= target;
  return (
    <View style={[s.track, track ? { backgroundColor: track } : null]}>
      <View style={{ width: `${Math.min(100, (value / target) * 100)}%`, height: '100%', borderRadius: 5, backgroundColor: color ?? (done ? C.good : C.accent) }} />
    </View>
  );
}

export function Toggle({ label, detail, value, onChange }: { label: string; detail: string; value: boolean; onChange: (v: boolean) => void }) {
  const { play, tapHaptic } = useApp();
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} style={s.row}
      onPress={() => { tapHaptic(); play('tap'); onChange(!value); }}>
      <View style={{ flex: 1 }}>
        <Text style={text.strong}>{label}</Text>
        <Text style={[text.body, { fontSize: 14, lineHeight: 19 }]}>{detail}</Text>
      </View>
      <View style={[s.switch, { backgroundColor: value ? C.good : C.paperDim, borderColor: value ? C.good : C.off, alignItems: value ? 'flex-end' : 'flex-start' }]}>
        <View style={s.knob}>{value ? <Icon name="check" size={14} color={C.dark} /> : null}</View>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  face: { ...SHAPE.button, borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10, paddingVertical: 6 },
  icon: { width: 48, height: 48, ...SHAPE.icon, borderWidth: 2, borderColor: C.line, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: C.paper, ...SHAPE.card, borderWidth: 2, borderColor: C.line, padding: 20 },
  track: { height: 10, borderRadius: 5, backgroundColor: C.paperDim, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 64, paddingVertical: 8 },
  switch: { width: 56, height: 32, borderRadius: 16, borderWidth: 2, padding: 2, justifyContent: 'center' },
  knob: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' },
});

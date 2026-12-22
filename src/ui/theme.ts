import { StyleSheet } from 'react-native';
/** Deep-space botanical: ink-violet night, luminous leaves, warm petals. `ink` is the text colour, so it is light. */
export const C = {
  night: '#150A2E', dusk: '#2B1560', haze: '#46238A',
  ink: '#FFF4DC', inkSoft: '#CBBDEE', paper: '#2A1857', paperDim: '#402A7A', line: '#6650AE', off: '#7D6BB5',
  primary: '#8EF0B4', primaryEdge: '#D6FFE4', onPrimary: '#1B0E3B',
  accent: '#FFB3D4', accentEdge: '#FFDDEB', onAccent: '#3A1040',
  good: '#5FE3A1', white: '#FFFFFF', dark: '#1B0E3B',
  dew: '#8BE6FF', dewDeep: '#2E9FE0', sun: '#FFD25E', petal: '#FF8FC4', rock: '#CDB9D8', rockDark: '#8F7AA8', ember: '#FF8A66',
};
export const F = { display: 'Righteous_400Regular', body: 'Figtree_600SemiBold', bold: 'Figtree_800ExtraBold' };
/** Buttons and cards are leaves: two round corners, two tight ones. */
export const leaf = (big: number, small: number) => ({ borderTopLeftRadius: big, borderBottomRightRadius: big, borderTopRightRadius: small, borderBottomLeftRadius: small });
export const SHAPE = { button: leaf(28, 9), card: leaf(44, 14), icon: leaf(20, 7), chip: leaf(18, 6) };
export const text = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 30, color: C.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.inkSoft },
  strong: { fontFamily: F.bold, fontSize: 16, color: C.ink },
});

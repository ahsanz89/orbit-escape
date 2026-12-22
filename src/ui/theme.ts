import { StyleSheet } from 'react-native';
// REPLACE EVERYTHING HERE with this game's own palette and fonts. Keep the token names: kit.tsx uses them.
export const C = {
  ink: '#1D2433', inkSoft: '#5A6376', paper: '#FFFFFF', paperDim: '#EDEFF4', line: '#D5DAE4', off: '#AEB6C4',
  primary: '#FFD23F', primaryEdge: '#D98E12', onPrimary: '#1D2433',
  accent: '#FF6B4A', accentEdge: '#B8391F', onAccent: '#1D2433',
  plainEdge: '#C2C9D6', softEdge: '#C2C9D6', good: '#2FB58A', white: '#FFFFFF',
};
export const F = { display: 'BowlbyOne_400Regular', body: 'Figtree_600SemiBold', bold: 'Figtree_800ExtraBold' };
/** Shape of buttons and cards: change these so games do not share a silhouette. */
export const SHAPE = { button: 20, card: 26, icon: 16, edge: 6 };
export const text = StyleSheet.create({
  title: { fontFamily: F.display, fontSize: 30, color: C.ink },
  body: { fontFamily: F.body, fontSize: 16, lineHeight: 23, color: C.inkSoft },
  strong: { fontFamily: F.bold, fontSize: 16, color: C.ink },
});

import React, { memo, useId } from 'react';
import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SKINS } from '../engine/meta';
import type { Planet } from '../engine/planets';
import { C } from './theme';

const f = (n: number) => n.toFixed(1);
const around = (n: number) => Array.from({ length: n }, (_, i) => (i * 360) / n);

/* ---------- Plants. Drawn standing on (0, 0) and growing towards -y, about 26 units tall. ---------- */

function Head({ p }: { p: Planet }) {
  switch (p.flower) {
    case 'daisy':
      return <G>{around(8).map((a) => <Ellipse key={a} cx={0} cy={-5} rx={2.5} ry={4.6} fill={p.petal} transform={`rotate(${a})`} />)}<Circle r={3.2} fill={p.heart} /><Circle cx={-1} cy={-1} r={1} fill="#FFFFFF" opacity={0.5} /></G>;
    case 'sun':
      return <G>{around(12).map((a) => <Path key={a} d="M-2 -3 L0 -10.5 L2 -3 Z" fill={p.petal} transform={`rotate(${a})`} />)}<Circle r={4.4} fill={p.heart} /><Circle r={2.4} fill={p.petal} opacity={0.35} /></G>;
    case 'star':
      return <G>{around(6).map((a) => <Path key={a} d="M0 0 Q-3.6 -5 0 -10.5 Q3.6 -5 0 0 Z" fill={p.petal} transform={`rotate(${a})`} />)}{around(6).map((a) => <Path key={a} d="M0 0 L0 -5" stroke={p.heart} strokeWidth={1} transform={`rotate(${a})`} />)}<Circle r={2} fill={p.heart} /></G>;
    case 'tulip':
      return <G transform="translate(0 3)"><Path d="M-7 -11 Q-3 -8 0 -12 Q3 -8 7 -11 Q9 0 0 2 Q-9 0 -7 -11 Z" fill={p.petal} /><Path d="M0 -12 Q4.4 -5 0 2 Q-4.4 -5 0 -12 Z" fill={p.heart} opacity={0.55} /></G>;
    case 'bell':
      return <G>{[-6, 6].map((x) => <G key={x} transform={`translate(${x} -2) rotate(${x * 2})`}><Path d="M-4 4 Q-4 -5 0 -5 Q4 -5 4 4 Q2 2.6 0 4.4 Q-2 2.6 -4 4 Z" fill={p.petal} /><Circle cy={5} r={1.4} fill={p.heart} /></G>)}<Path d="M-6 -7 Q0 -12 6 -7" stroke={p.leaf} strokeWidth={1.6} fill="none" /></G>;
    case 'lotus':
      return <G transform="translate(0 3)">{[-62, 62, -34, 34, 0].map((a, i) => <Path key={a} d="M0 1 Q-4.6 -6 0 -12 Q4.6 -6 0 1 Z" fill={p.petal} opacity={i < 2 ? 0.7 : i < 4 ? 0.88 : 1} transform={`rotate(${a})`} />)}<Circle cy={-2} r={2} fill={p.heart} /></G>;
    case 'puff':
      return <G><Circle r={8.4} fill={p.petal} opacity={0.28} />{around(10).map((a) => <G key={a} transform={`rotate(${a})`}><Path d="M0 0 V-7" stroke={p.petal} strokeWidth={0.8} /><Circle cy={-7.6} r={1.5} fill={p.petal} /></G>)}<Circle r={2.2} fill={p.heart} /></G>;
    case 'toadstool':
      return <G transform="translate(0 4)"><Path d="M-3 0 Q-2 8 -3.4 13 H3.4 Q2 8 3 0 Z" fill="#FFF3DC" /><Path d="M-10 1 Q-10 -10 0 -10 Q10 -10 10 1 Q0 4 -10 1 Z" fill={p.petal} /><Circle cx={-4.6} cy={-3} r={1.8} fill={p.heart} /><Circle cx={2} cy={-6} r={2} fill={p.heart} /><Circle cx={6} cy={-1.4} r={1.3} fill={p.heart} /></G>;
  }
}
const LeafPair = ({ y, k, color }: { y: number; k: number; color: string }) => (
  <G transform={`translate(0 ${y}) scale(${k})`}><Path d="M0 0 Q-3 -7 -9 -6 Q-8 0 0 0 Z M0 0 Q3 -7 9 -6 Q8 0 0 0 Z" fill={color} /></G>
);
/** stage 0 seed, 1 sprout, 2 bud, 3 flower */
export function Plant({ p, stage }: { p: Planet; stage: number }) {
  if (stage <= 0) return <G><Path d="M-8 1 Q0 -6 8 1 Z" fill={p.soilDark} /><Ellipse cy={-2.6} rx={2.2} ry={3} fill={p.heart} /></G>;
  if (stage === 1) return <G><Path d="M0 1 V-7" stroke={p.leaf} strokeWidth={2} strokeLinecap="round" /><LeafPair y={-6} k={0.85} color={p.leaf} /></G>;
  if (stage === 2) return <G><Path d="M0 1 V-13" stroke={p.leaf} strokeWidth={2} strokeLinecap="round" /><LeafPair y={-3} k={0.9} color={p.leaf} /><Path d="M-4 -12 Q-4 -20 0 -21 Q4 -20 4 -12 Q0 -9 -4 -12 Z" fill={p.petal} /><Path d="M-4.4 -11 Q-2 -16 0 -11.6 Q2 -16 4.4 -11 Q0 -7 -4.4 -11 Z" fill={p.leaf} /></G>;
  return <G>{p.flower === 'toadstool' ? null : <Path d="M0 1 V-16" stroke={p.leaf} strokeWidth={2.2} strokeLinecap="round" />}<LeafPair y={-1} k={1} color={p.leaf} /><G transform="translate(0 -17)"><Head p={p} /></G></G>;
}
export const PlantArt = memo(function PlantArt({ p, stage, size }: { p: Planet; stage: number; size: number }) {
  return <Svg width={size} height={size} viewBox="-15 -29 30 30"><Plant p={p} stage={stage} /></Svg>;
});

/* ---------- Planets. Radius 78 in a 180-unit box centred on (0, 0). ---------- */

const R = 78;
const tufts = (n: number, seed: number, tall: number) => {
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = ((i + ((i * 37 + seed) % 10) / 14) / n) * Math.PI * 2;
    const h = R + tall * (0.6 + ((i * 53 + seed) % 10) / 22);
    const w = 0.035;
    const pt = (q: number, r: number) => `${f(Math.cos(q) * r)} ${f(Math.sin(q) * r)}`;
    d += `M${pt(a - w, R - 3)} Q${pt(a - w * 0.2, R + 2)} ${pt(a - w * 0.9, h)} Q${pt(a + w * 0.4, R + 2)} ${pt(a + w, R - 3)} Z `;
  }
  return d;
};
const GRASS = tufts(64, 3, 8);
const WILD = [tufts(20, 7, 12), tufts(23, 1, 13), tufts(26, 5, 14)];
const LAND = 'M-70 -14 Q-60 -52 -26 -62 Q-6 -66 -8 -48 Q-12 -34 -30 -34 Q-44 -30 -42 -12 Q-44 4 -58 2 Q-72 0 -70 -14 Z M14 -70 Q46 -64 62 -38 Q70 -20 56 -18 Q42 -20 40 -36 Q36 -50 20 -50 Q4 -56 14 -70 Z M-52 30 Q-34 20 -20 34 Q-8 50 -22 64 Q-34 72 -50 54 Q-62 40 -52 30 Z M24 34 Q40 14 62 14 Q76 18 66 40 Q54 62 34 66 Q18 66 18 52 Q18 42 24 34 Z';

/** Gradient names must be unique across every screen that is mounted. */
const useName = () => `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
export function Atmosphere({ color, size }: { color: string; size: number }) {
  const id = useName();
  return <Svg width={size} height={size} viewBox="-130 -130 260 260">
    <Defs><RadialGradient id={id} cx="0" cy="0" r="130" gradientUnits="userSpaceOnUse"><Stop offset="0.56" stopColor={color} stopOpacity={0.5} /><Stop offset="0.72" stopColor={color} stopOpacity={0.16} /><Stop offset="1" stopColor={color} stopOpacity={0} /></RadialGradient></Defs>
    <Circle r={130} fill={`url(#${id})`} />
  </Svg>;
}
function Bare({ p }: { p: Planet }) {
  return (
    <G>
      <Circle r={R} fill={p.soil} />
      <Path d={`M${-R} 0 A${R} ${R} 0 0 0 ${R} 0 A${R} ${R} 0 0 0 ${f(R * 0.45)} ${f(-R * 0.89)} A${R} ${R} 0 0 1 ${-R} 0 Z`} fill={p.soilDark} opacity={0.45} />
      {[[-34, -40, 13], [40, -34, 9], [-52, 14, 8], [36, 42, 14], [-22, 54, 9], [58, 4, 6]].map(([x, y, r]) => (
        <G key={x}><Ellipse cx={x} cy={y} rx={r} ry={r * 0.78} fill={p.soilDark} /><Ellipse cx={x + 1} cy={y + 2} rx={r * 0.8} ry={r * 0.56} fill={p.soil} opacity={0.6} /></G>
      ))}
    </G>
  );
}
function Lush({ p }: { p: Planet }) {
  return (
    <G>
      <Path d={GRASS} fill={p.leaf} />
      <Circle r={R} fill={p.lush} />
      <Path d={LAND} fill={p.lushDark} opacity={0.75} />
      <Path d={`M${-R} 0 A${R} ${R} 0 0 0 ${R} 0 A${R} ${R} 0 0 0 ${f(R * 0.45)} ${f(-R * 0.89)} A${R} ${R} 0 0 1 ${-R} 0 Z`} fill={p.lushDark} opacity={0.35} />
      <Circle r={R - 2} fill="none" stroke={p.leaf} strokeWidth={3} opacity={0.7} />
    </G>
  );
}
/** First green: moss in crisp patches on the bare soil, so a half-grown planet never looks muddy. */
function Moss({ p }: { p: Planet }) {
  return <G><Path d={GRASS} fill={p.leaf} /><Path d={LAND} fill={p.lush} stroke={p.leaf} strokeWidth={2.5} strokeLinejoin="round" /></G>;
}
/** Wildflowers that appear in the bare stretches after each clean lap. */
function Wild({ p, layer }: { p: Planet; layer: number }) {
  return (
    <G>
      <Path d={WILD[layer]} fill={layer % 2 ? p.leaf : p.lush} />
      {around(7).map((a, i) => {
        const q = ((a + layer * 17 + (i * 23) % 19) * Math.PI) / 180;
        const r = R + 5 + ((i * 5 + layer) % 4);
        return <G key={a}><Circle cx={f(Math.cos(q) * r)} cy={f(Math.sin(q) * r)} r={2.6} fill={i % 2 ? p.petal : p.heart} /><Circle cx={f(Math.cos(q) * r)} cy={f(Math.sin(q) * r)} r={1} fill="#FFFFFF" /></G>;
      })}
    </G>
  );
}
export const PlanetLayer = memo(function PlanetLayer({ p, kind, layer = 0, size }: { p: Planet; kind: 'bare' | 'moss' | 'lush' | 'wild'; layer?: number; size: number }) {
  return <Svg width={size} height={size} viewBox="-100 -100 200 200">{kind === 'bare' ? <Bare p={p} /> : kind === 'moss' ? <Moss p={p} /> : kind === 'lush' ? <Lush p={p} /> : <Wild p={p} layer={layer} />}</Svg>;
});

/** The planet's face: asleep while bare, waking as it greens, beaming when finished. */
export const Face = memo(function Face({ mood, size }: { mood: 0 | 1 | 2; size: number }) {
  const line = { stroke: C.dark, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };
  return (
    <Svg width={size} height={size * 0.6} viewBox="-50 -30 100 60">
      <Ellipse cx={-32} cy={10} rx={8} ry={5} fill={C.petal} opacity={mood ? 0.65 : 0.35} /><Ellipse cx={32} cy={10} rx={8} ry={5} fill={C.petal} opacity={mood ? 0.65 : 0.35} />
      {mood === 0 ? <Path d="M-28 -2 Q-20 5 -12 -2 M12 -2 Q20 5 28 -2 M-4 13 Q0 16 4 13" {...line} /> : null}
      {mood === 1 ? <G><Ellipse cx={-20} cy={-3} rx={5.5} ry={7.5} fill={C.dark} /><Ellipse cx={20} cy={-3} rx={5.5} ry={7.5} fill={C.dark} /><Circle cx={-18} cy={-6} r={2.2} fill="#FFFFFF" /><Circle cx={22} cy={-6} r={2.2} fill="#FFFFFF" /><Path d="M-7 11 Q0 17 7 11" {...line} /></G> : null}
      {mood === 2 ? <G><Path d="M-28 1 Q-20 -10 -12 1 M12 1 Q20 -10 28 1" {...line} /><Path d="M-11 8 Q0 26 11 8 Z" fill={C.dark} /><Path d="M-5 15 Q0 12 5 15 Q0 21 -5 15 Z" fill={C.petal} /></G> : null}
    </Svg>
  );
});

/** A finished planet in one picture, for menus. Bare and asleep when `stars` is 0. */
export const PlanetPortrait = memo(function PlanetPortrait({ p, size, stars = 3, beds = 7, face = true }: { p: Planet; size: number; stars?: number; beds?: number; face?: boolean }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="-108 -108 216 216">
        {stars > 0 ? <G><Lush p={p} />{WILD.slice(0, stars).map((_, i) => <Wild key={i} p={p} layer={i} />)}</G> : <Bare p={p} />}
        {around(beds).map((a) => <G key={a} transform={`rotate(${a + 12}) translate(0 ${-R + 1}) scale(${stars > 0 ? 1.1 : 1})`}><Plant p={p} stage={stars > 0 ? 3 : 0} /></G>)}
      </Svg>
      {face ? <View style={{ position: 'absolute' }}><Face mood={stars > 0 ? 2 : 0} size={size * 0.36} /></View> : null}
    </View>
  );
});

/* ---------- Spout, the flying watering can. Faces right, the way it flies. ---------- */

export const Spout = memo(function Spout({ size, skin = 0, thirsty = false }: { size: number; skin?: number; thirsty?: boolean }) {
  const k = SKINS[skin] ?? SKINS[0];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {/* leaf wings */}
      <Path d="M44 28 Q20 26 12 4 Q38 2 48 24 Z" fill={C.good} /><Path d="M52 26 Q50 6 68 -1 Q74 16 58 28 Z" fill="#A8F7C8" /><Path d="M18 8 Q34 12 45 26 M66 4 Q58 14 54 26" stroke="#2A8F6B" strokeWidth={2} fill="none" />
      {/* handle and spout */}
      <Path d="M28 40 Q2 34 6 58 Q9 76 30 72" stroke={k.shade} strokeWidth={8} fill="none" strokeLinecap="round" />
      <Path d="M66 70 Q80 66 84 42" stroke={k.shade} strokeWidth={12} fill="none" strokeLinecap="round" />
      <Path d="M72 46 L82 32 Q96 34 99 46 L88 52 Z" fill={k.trim} />
      {/* body */}
      <Path d="M24 40 Q24 28 48 28 Q72 28 72 40 L77 78 Q77 92 48 92 Q19 92 19 78 Z" fill={k.body} />
      <Path d="M20 76 Q48 86 76 76 L77 80 Q77 92 48 92 Q19 92 19 80 Z" fill={k.shade} />
      <Ellipse cx={48} cy={34} rx={22} ry={5} fill={thirsty ? k.shade : C.dew} /><Ellipse cx={48} cy={34} rx={22} ry={5} fill="none" stroke={k.trim} strokeWidth={3.5} />
      <Path d="M27 46 Q25 60 25 68" stroke="#FFFFFF" strokeWidth={4} strokeLinecap="round" opacity={0.55} fill="none" />
      {/* face */}
      <Ellipse cx={42} cy={57} rx={5} ry={7} fill={C.dark} /><Ellipse cx={62} cy={57} rx={5} ry={7} fill={C.dark} /><Circle cx={44} cy={54} r={2} fill="#FFFFFF" /><Circle cx={64} cy={54} r={2} fill="#FFFFFF" />
      {thirsty ? <Path d="M47 74 Q52 69 57 74" stroke={C.dark} strokeWidth={3.5} strokeLinecap="round" fill="none" /> : <Path d="M46 69 Q52 77 58 69" stroke={C.dark} strokeWidth={3.5} strokeLinecap="round" fill="none" />}
      <Ellipse cx={33} cy={67} rx={4.5} ry={3} fill={C.ember} opacity={0.6} /><Ellipse cx={69} cy={67} rx={4} ry={3} fill={C.ember} opacity={0.6} />
    </Svg>
  );
});

/* ---------- Things in the sky and small symbols ---------- */

const ROCKS = [
  'M-15 -4 L-9 -14 L4 -15 L14 -8 L15 5 L7 14 L-7 14 L-15 7 Z',
  'M-14 -8 L-3 -15 L10 -13 L16 -1 L11 12 L-2 15 L-13 10 L-16 1 Z',
  'M-15 0 L-12 -11 L0 -16 L12 -11 L15 2 L10 13 L-3 14 L-13 11 Z',
];
/** Dozing space rocks: jagged, so they can never be mistaken for a round drop. */
export const RockArt = memo(function RockArt({ kind, size }: { kind: number; size: number }) {
  const d = ROCKS[kind % ROCKS.length];
  return (
    <Svg width={size} height={size} viewBox="-19 -19 38 38">
      <Path d={d} fill={C.rock} stroke={C.ember} strokeWidth={3} strokeLinejoin="round" />
      <Path d="M-13 8 L-6 13 L7 13 L13 4 Q2 10 -13 8 Z" fill={C.rockDark} opacity={0.7} />
      <Circle cx={8} cy={-7} r={2.6} fill={C.rockDark} opacity={0.6} /><Circle cx={-9} cy={-7} r={1.8} fill={C.rockDark} opacity={0.6} />
      <Path d="M-8 -1 Q-5 2 -2 -1 M3 -1 Q6 2 9 -1 M-1 6 Q1 4 3 6" stroke={C.dark} strokeWidth={2} strokeLinecap="round" fill="none" />
    </Svg>
  );
});
export const Springs = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="-19 -19 38 38"><Path d="M-17 -4 Q-26 -12 -17 -17 M17 -4 Q26 -12 17 -17" stroke={C.sun} strokeWidth={3} strokeLinecap="round" fill="none" transform="scale(0.8)" /></Svg>
);
const DROP = 'M0 -12 Q9 -1 9 4 A9 9 0 0 1 -9 4 Q-9 -1 0 -12 Z';
export const DewArt = memo(function DewArt({ size, empty = false }: { size: number; empty?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="-14 -14 28 28">
      {empty ? <Path d={DROP} fill={C.dark} fillOpacity={0.35} stroke={C.dark} strokeOpacity={0.55} strokeWidth={2} /> : <G><Path d={DROP} fill={C.dew} stroke="#FFFFFF" strokeWidth={2} /><Path d="M-4.5 5 A5 5 0 0 0 0 9" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" fill="none" /></G>}
    </Svg>
  );
});
export const BubbleArt = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="-16 -16 32 32"><Circle r={14} fill={C.dew} fillOpacity={0.18} stroke="#E8FBFF" strokeWidth={2} /><Path d="M-9 -4 A10 10 0 0 1 -3 -9.6" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" fill="none" /><Circle cx={6} cy={7} r={1.8} fill="#FFFFFF" /></Svg>
);
export const BreezeArt = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="-16 -16 32 32"><Circle r={14} fill={C.dark} stroke={C.sun} strokeWidth={2} /><Path d="M-9 -3 H3 A3.4 3.4 0 1 0 -0.4 -6.6 M-9 2 H7 A3.4 3.4 0 1 1 3.8 5.8 M-7 7 H-1" stroke={C.sun} strokeWidth={2.4} strokeLinecap="round" fill="none" /></Svg>
);
export const BreezeRing = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="-50 -50 100 100">{[0, 120, 240].map((a) => <Path key={a} d="M0 -44 Q30 -44 42 -18 M0 -34 Q18 -34 28 -20" stroke={C.sun} strokeWidth={3.5} strokeLinecap="round" fill="none" opacity={0.9} transform={`rotate(${a})`} />)}</Svg>
);
/** Leaves are the player's spare bumps; a lost one is an outline. */
export const LeafArt = ({ size, lost = false }: { size: number; lost?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d="M3 21 Q1 5 21 3 Q22 21 7 19 Z" fill={lost ? 'none' : C.good} stroke={lost ? C.off : '#D6FFE4'} strokeWidth={1.8} strokeDasharray={lost ? '3 3' : undefined} /><Path d="M4 20 Q10 12 16 8" stroke={lost ? C.off : '#2A8F6B'} strokeWidth={2} strokeLinecap="round" fill="none" /></Svg>
);
const STAR = 'M12 1.5 L15.2 8.4 L22.6 9.3 L17.1 14.4 L18.6 21.8 L12 18.1 L5.4 21.8 L6.9 14.4 L1.4 9.3 L8.8 8.4 Z';
export const StarArt = ({ size, on = true }: { size: number; on?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24"><Path d={STAR} fill={on ? C.sun : 'none'} stroke={on ? '#FFF0BF' : C.off} strokeWidth={1.8} strokeLinejoin="round" /></Svg>
);
export const Stars = ({ earned, size = 22 }: { earned: number; size?: number }) => (
  <View accessible accessibilityLabel={`${earned} of 3 stars`} style={{ flexDirection: 'row', gap: size * 0.14 }}>{[0, 1, 2].map((i) => <StarArt key={i} size={size} on={i < earned} />)}</View>
);

/* ---------- The sky: ink violet, framed by huge dim leaves ---------- */

const leaflet = (x: number, y: number, a: number, k: number) => `<${x},${y},${a},${k}>`;
function Frond({ color, transform }: { color: string; transform: string }) {
  return (
    <G transform={transform}>
      <Path d="M0 0 Q30 -90 120 -150" stroke={color} strokeWidth={5} fill="none" strokeLinecap="round" />
      {[[6, -20, -78], [16, -46, -70], [31, -72, -62], [51, -97, -54], [77, -121, -46], [106, -142, -36]].flatMap(([x, y, a], i) => [a - 58, a + 62].map((q) => (
        <Path key={leaflet(x, y, q, i)} d="M0 0 Q14 -16 52 -5 Q30 14 0 0 Z" fill={color} transform={`translate(${x} ${y}) rotate(${q}) scale(${1.15 - i * 0.09})`} />
      )))}
      <Path d="M0 0 Q14 -16 50 -4 Q30 14 0 0 Z" fill={color} transform="translate(119 -149) rotate(-34) scale(.7)" />
    </G>
  );
}
export const Sky = memo(function Sky({ width: w, height: h, dim = false }: { width: number; height: number; dim?: boolean }) {
  const k = Math.min(w / 390, h / 700, 1.9);
  const id = useName();
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <Defs>
        <RadialGradient id={id} cx={w * 0.5} cy={h * 0.52} r={Math.max(w, h) * 0.62} gradientUnits="userSpaceOnUse"><Stop offset="0" stopColor={dim ? C.dusk : C.haze} /><Stop offset="0.5" stopColor={dim ? '#21104C' : C.dusk} /><Stop offset="1" stopColor={C.night} /></RadialGradient>
        <ClipPath id={`${id}c`}><Rect width={w} height={h} /></ClipPath>
      </Defs>
      <Rect width={w} height={h} fill={`url(#${id})`} />
      <G clipPath={`url(#${id}c)`}>
        {Array.from({ length: 64 }, (_, i) => {
          const x = ((i * 0.61803 + 0.13) % 1) * w;
          const y = ((i * 0.41421 + 0.31) % 1) * h;
          return <Circle key={i} cx={f(x)} cy={f(y)} r={i % 9 === 0 ? 2 : i % 3 === 0 ? 1.3 : 0.8} fill={i % 5 === 0 ? C.petal : i % 7 === 0 ? C.dew : '#FFF4DC'} opacity={0.35 + ((i * 7) % 6) / 10} />;
        })}
        <Frond color="#34196B" transform={`translate(${f(-26 * k)} ${f(h * 0.3)}) scale(${f(k * 1.05)}) rotate(-18)`} />
        <Frond color="#3D2080" transform={`translate(${f(w + 20 * k)} ${f(h + 26 * k)}) scale(${f(-k * 1.2)} ${f(k * 1.2)}) rotate(-8)`} />
        <Frond color="#2C1560" transform={`translate(${f(-14 * k)} ${f(h + 34 * k)}) scale(${f(k * 1.3)})`} />
        <Frond color="#2C1560" transform={`translate(${f(w + 34 * k)} ${f(-16 * k)}) scale(${f(-k)} ${f(-k)}) rotate(6)`} />
      </G>
    </Svg>
  );
});

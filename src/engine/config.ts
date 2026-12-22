/** All tuning lives here. Units are world units (360 = one phone width); angles are radians, clockwise from 3 o'clock. */
export const WORLD = {
  planetR: 78,
  /** The two orbits: low waters the beds, high collects dew. */
  lowR: 114,
  highR: 156,
  /** Radial units per second. A full change of orbit takes 0.175 s. */
  switchSpeed: 240,
  /** Craft and rock touch when their centres are closer than this. Both are drawn larger. */
  touch: 21,
  dewReach: 20,
  /** A bed is watered when the can is this close to the low orbit … */
  waterReach: 14,
  /** … and within this angle of the bed. */
  waterAngle: 0.105,
  waterMax: 6,
  leaves: 3,
  /** Waterings from seed to flower. */
  growth: 3,
  /** How far ahead things are placed, and how far ahead they can be seen. */
  aheadPlaced: 5,
  aheadSeen: 4.3,
  travelTime: 2.8,
  bubbleTime: 10,
  breezeTime: 8,
  breezeAngle: 0.4,
  safeTime: 1.6,
  chainStep: 8,
  maxMultiplier: 5,
  closeTime: 0.38,
  easyPlanets: 5,
  easyRefill: 1.2,
  /** A hopping rock settles into its final orbit between these times before you meet it. */
  hopFrom: 1.7,
  hopTo: 1.2,
};
/** The simulation always advances in fixed steps, so a seed plus the same taps replays identically. */
export const STEP = 1 / 120;
export const ROCK_VIEWS = 12;
export const DEW_VIEWS = 18;
export const TAU = Math.PI * 2;

const deg = (d: number) => (d * Math.PI) / 180;
/** Beds grow in groups; the bare stretches between groups are where dew and rocks are. */
export const LAYOUTS = [
  { groups: 3, size: 2, gap: deg(26) },
  { groups: 4, size: 2, gap: deg(26) },
  { groups: 2, size: 4, gap: deg(24) },
  { groups: 3, size: 3, gap: deg(26) },
  { groups: 4, size: 1, gap: 0 }, // tutorial
];
const LAYOUT_ORDER = [0, 0, 1, 2, 3, 1, 3, 2];
export const MAX_BEDS = 9;

export function layoutFor(planet: number, tutorial: boolean): number {
  'worklet';
  return tutorial ? 4 : LAYOUT_ORDER[planet < LAYOUT_ORDER.length ? planet : 2 + ((planet - 2) % 6)];
}
/** Angle of a bed, measured from where the craft arrived at the planet. */
export function bedAngle(layout: number, bed: number): number {
  'worklet';
  const l = LAYOUTS[layout];
  const group = Math.floor(bed / l.size);
  return ((group + 0.5) * Math.PI * 2) / l.groups + ((bed % l.size) - (l.size - 1) / 2) * l.gap;
}
/** Flight speed in radians per second. It is constant around any one planet. */
export function omegaFor(planet: number, easy: boolean): number {
  'worklet';
  return easy ? 0.85 : Math.min(1.6, 1 + planet * 0.06);
}
/** Smallest "tap now" window any rock may leave, in seconds. */
export function requiredWindow(planet: number, easy: boolean): number {
  'worklet';
  return easy ? 0.36 : Math.max(0.2, 0.32 - planet * 0.015);
}

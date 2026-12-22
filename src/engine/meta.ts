import type { Progress } from '../storage/storage';
import { PLANETS } from './planets';

/** What a trip has achieved. Plain numbers, so a mission can measure any of them. */
export interface TripResult {
  score: number; dew: number; watered: number; blooms: number; planets: number; perfects: number; closeCalls: number; bestChain: number; cleanLaps: number;
}
/** A planet grown on this trip, by its place in PLANETS. */
export interface Grown { planet: number; stars: number }

export const SKINS = [
  { name: 'Spout', body: '#FFC94D', shade: '#D98A2B', trim: '#FF7A5C', cost: 0 },
  { name: 'Minty', body: '#8EF0C4', shade: '#3FB58D', trim: '#FFF3DC', cost: 60 },
  { name: 'Ladybird', body: '#FF6F6F', shade: '#C2394E', trim: '#FFD95A', cost: 140 },
  { name: 'Moonlight', body: '#C9D3FF', shade: '#7F8BD6', trim: '#FFD95A', cost: 240 },
  { name: 'Blossom', body: '#FFB0D5', shade: '#DB6BA2', trim: '#8EF0C4', cost: 380 },
  { name: 'Copper', body: '#F0A07A', shade: '#A9583F', trim: '#7CE0E8', cost: 600 },
];

type Measure = keyof TripResult;
export interface Mission { id: string; label: string; measure: Measure; target: number; reward: number }
/** Three are active at a time, in this order. All are "in one trip". */
export const MISSIONS: Mission[] = [
  { id: 'water10', label: 'Water 10 beds', measure: 'watered', target: 10, reward: 10 },
  { id: 'planet1', label: 'Finish a planet', measure: 'planets', target: 1, reward: 15 },
  { id: 'dew15', label: 'Collect 15 dew', measure: 'dew', target: 15, reward: 15 },
  { id: 'lap2', label: 'Fly 2 clean laps', measure: 'cleanLaps', target: 2, reward: 20 },
  { id: 'chain16', label: 'Water 16 in a row', measure: 'bestChain', target: 16, reward: 20 },
  { id: 'close3', label: 'Make 3 close calls', measure: 'closeCalls', target: 3, reward: 25 },
  { id: 'perfect1', label: 'Earn 3 stars on a planet', measure: 'perfects', target: 1, reward: 30 },
  { id: 'planet3', label: 'Finish 3 planets', measure: 'planets', target: 3, reward: 30 },
  { id: 'score4000', label: 'Score 4,000', measure: 'score', target: 4000, reward: 40 },
  { id: 'bloom30', label: 'Open 30 flowers', measure: 'blooms', target: 30, reward: 50 },
  { id: 'chain60', label: 'Water 60 in a row', measure: 'bestChain', target: 60, reward: 60 },
  { id: 'planet7', label: 'Finish 7 planets', measure: 'planets', target: 7, reward: 80 },
  { id: 'perfect5', label: 'Earn 3 stars on 5 planets', measure: 'perfects', target: 5, reward: 100 },
  { id: 'score20000', label: 'Score 20,000', measure: 'score', target: 20000, reward: 150 },
];
export const activeMissions = (p: Progress): Mission[] => MISSIONS.filter((m) => (p.missions[m.id] ?? 0) < m.target).slice(0, 3);

export const grownCount = (p: Progress): number => PLANETS.filter((q) => p.galaxy[q.id]).length;
export const totalStars = (p: Progress): number => PLANETS.reduce((n, q) => n + (p.galaxy[q.id] ?? 0), 0);

/**
 * The planets a trip visits, as indexes into PLANETS: the chosen one first, then the ones with fewest
 * stars. So a trip always adds something to the galaxy until every planet has three stars.
 */
export function planRoute(p: Progress, first?: number): number[] {
  const route = PLANETS.map((_, i) => i).sort((a, b) => (p.galaxy[PLANETS[a].id] ?? 0) - (p.galaxy[PLANETS[b].id] ?? 0) || a - b);
  return first === undefined || !PLANETS[first] ? route : [first, ...route.filter((i) => i !== first)];
}

/** Records a finished planet at once, so closing the app mid-trip never loses one. */
export function addPlanet(p: Progress, g: Grown): Progress {
  const id = PLANETS[g.planet].id;
  return { ...p, galaxy: { ...p.galaxy, [id]: Math.max(p.galaxy[id] ?? 0, g.stars) } };
}

export interface Settled { progress: Progress; completed: Mission[]; newBest: boolean }
/**
 * Banks a trip. A trip that was continued is settled twice, so pass what was already banked: only
 * the difference is paid, and it still counts as one trip.
 */
export function settleTrip(p: Progress, run: TripResult, banked: TripResult | null = null): Settled {
  const missions = { ...p.missions };
  const completed: Mission[] = [];
  for (const m of activeMissions(p)) {
    missions[m.id] = Math.max(missions[m.id] ?? 0, Math.min(run[m.measure], m.target));
    if (missions[m.id] >= m.target) completed.push(m);
  }
  const reward = completed.reduce((sum, m) => sum + m.reward, 0);
  return {
    completed,
    newBest: run.score > p.best,
    progress: { ...p, missions, best: Math.max(p.best, run.score), coins: p.coins + run.dew - (banked?.dew ?? 0) + reward, runs: p.runs + (banked ? 0 : 1) },
  };
}

/** Uses an owned can or buys it. Returns null when there is not enough dew. */
export function chooseSkin(p: Progress, i: number): Progress | null {
  if (!SKINS[i]) return null;
  if (p.unlocked.includes(i)) return { ...p, skin: i };
  if (p.coins < SKINS[i].cost) return null;
  return { ...p, coins: p.coins - SKINS[i].cost, unlocked: [...p.unlocked, i], skin: i };
}

import { STEP, TAU, WORLD, bedAngle } from '../../src/engine/config';
import { advance, distance, laneR, rockAngle, rockRadius, tap, type Dew, type GameEvent, type GameState, type Rock } from '../../src/engine/game';

export const TICK = STEP * 1.0001;

/** Bed angles ahead of the craft that still need water, read from what is drawn on the planet. */
function thirstyBeds(s: GameState, until: number): number[] {
  const out: number[] = [];
  for (let n = s.nextBed; n < s.nextBed + s.growth.length * 2; n++) {
    const bed = n % s.growth.length;
    const at = s.origin + Math.floor(n / s.growth.length) * TAU + bedAngle(s.layout, bed);
    if (at > until) break;
    if (s.growth[bed] < WORLD.growth && !(n === s.nextBed && s.wet)) out.push(at);
  }
  return out;
}

/**
 * Plays like a person who looks only at the screen: things further ahead than `aheadSeen` do not
 * exist for it, and a rock counts as being in the orbit where it is drawn right now.
 * `slop` is random timing error on every tap, in seconds each way.
 */
export function pilot(slop: number, seed: number) {
  let r = seed * 7 + 1;
  let goalId = NaN;
  let error = 0;
  let lastEnd = -99;
  const err = () => { r = (r * 1103515245 + 12345) % 2147483648; return ((r / 2147483648) * 2 - 1) * slop; };
  return (s: GameState): GameEvent[] => {
    if (s.travel > 0) return [];
    const w = s.omega;
    const seen = s.theta + WORLD.aheadSeen;
    const clear = ((WORLD.touch + 1) / WORLD.switchSpeed) * w;
    const settle = (reach: number) => ((WORLD.highR - WORLD.lowR - reach) / WORLD.switchSpeed) * w;
    const wants: { lane: number; from: number; to: number; at: number }[] = [];
    for (const k of s.rocks) {
      if (k.broken || rockAngle(k, s.theta) > seen) continue;
      const lane = Math.abs(rockRadius(k, s.theta, w) - WORLD.lowR) < 21 ? 0 : 1;
      const h = WORLD.touch / laneR(lane as 0 | 1) / (1 - k.drift);
      wants.push({ lane: 1 - lane, from: k.at - h - clear, to: k.at + h - clear, at: k.at });
    }
    for (const at of thirstyBeds(s, seen)) wants.push({ lane: 0, from: at + WORLD.waterAngle / 2 - settle(WORLD.waterReach), to: at - WORLD.waterAngle / 2, at });
    if (s.water < WORLD.waterMax) for (const d of s.dews) if (!d.taken && d.at < seen) wants.push({ lane: 1, from: d.at - settle(12), to: d.at - 0.06, at: d.at });
    wants.sort((a, b) => a.from - b.from);
    for (const q of wants) if (q.lane === s.lane && q.from <= s.theta && q.to > lastEnd) lastEnd = q.to;
    const ahead = wants.filter((q) => q.to > s.theta && q.from > s.theta - 0.2);
    const i = ahead.findIndex((q) => q.lane !== s.lane);
    if (i < 0) return [];
    let end = lastEnd;
    for (const q of ahead.slice(0, i)) end = Math.max(end, q.to);
    const goal = ahead[i];
    if (goal.at !== goalId) { goalId = goal.at; error = err(); }
    const at = Math.max(goal.from - 0.35 * w, (end + goal.from) / 2) + error * w;
    if (s.theta < at) return [];
    lastEnd = -99;
    return tap(s);
  };
}

export function fly(s: GameState, steer: (s: GameState) => GameEvent[], until: (s: GameState) => boolean, max = 600): GameEvent[] {
  const all: GameEvent[] = [];
  if (s.phase === 'ready') tap(s);
  for (let i = 0; i < max * 120 && s.phase === 'playing' && !until(s); i++) all.push(...steer(s), ...advance(s, TICK));
  return all;
}

/** Everything a planet will throw at the player during its first `laps` laps. */
export function survey(s: GameState, laps: number): { rocks: Rock[]; dews: Dew[] } {
  const rocks = new Map<number, Rock>();
  const dews = new Map<number, Dew>();
  tap(s);
  s.origin += 0;
  const end = s.origin + laps * TAU;
  while (s.theta < end) {
    s.safe = 9;
    s.growth.fill(0);
    s.water = 0;
    for (const k of s.rocks) rocks.set(k.id, { ...k });
    for (const d of s.dews) dews.set(d.id, { ...d, taken: false });
    advance(s, TICK);
  }
  return { rocks: [...rocks.values()], dews: [...dews.values()] };
}

/**
 * Independent solver. It knows nothing about how a planet was laid out: it tries every possible
 * tap time (each 1/120 s) with the same flight physics and keeps every state that touches no rock and
 * waters every bed. Returns the lap in which it got stuck, or -1 when perfect laps exist.
 * Taps must be at least `rest` seconds apart, so the solution is one a thumb can play.
 */
export function solve(start: GameState, items: { rocks: Rock[]; dews: Dew[] }, laps: number, rest: number): number {
  const move = WORLD.switchSpeed * STEP;
  const levels = Math.round((WORLD.highR - WORLD.lowR) / move) + 1;
  const wait = Math.round(rest / STEP / 4); // counted in steps of 4 ticks to keep the search small
  const W = WORLD.waterMax + 1;
  const size = levels * 2 * (wait + 1) * W;
  let now = new Uint8Array(size);
  let next = new Uint8Array(size);
  const id = (r: number, lane: number, c: number, water: number) => ((r * 2 + lane) * (wait + 1) + c) * W + water;
  now[id(0, 0, 0, WORLD.waterMax)] = 1;
  const beds: number[] = [];
  for (let l = 0; l < laps; l++) for (let b = 0; b < start.growth.length; b++) beds.push(start.origin + l * TAU + bedAngle(start.layout, b));
  const dews = [...items.dews].sort((a, b) => a.at - b.at);
  // Water only exactly over a bed and gather dew only exactly at it: stricter than the game.
  let bed = 0;
  let dew = 0;
  let theta = start.origin;
  for (let n = 0; theta < start.origin + laps * TAU; n++) {
    theta += start.omega * STEP;
    const near = items.rocks.filter((k) => Math.abs(k.at - theta) < 1.2);
    const free: boolean[] = [];
    for (let r = 0; r < levels; r++) {
      const radius = Math.min(WORLD.highR, WORLD.lowR + r * move);
      free.push(near.every((k) => distance(radius, theta, rockRadius(k, theta, start.omega), rockAngle(k, theta)) >= WORLD.touch));
    }
    const bedNow = bed < beds.length && theta >= beds[bed];
    const dewNow = dew < dews.length && theta >= dews[dew].at;
    next.fill(0);
    let alive = false;
    for (let r = 0; r < levels; r++) for (let lane = 0; lane < 2; lane++) for (let c = 0; c <= wait; c++) for (let water = 0; water < W; water++) {
      if (!now[id(r, lane, c, water)]) continue;
      const c2 = n % 4 === 0 ? Math.max(0, c - 1) : c;
      for (let act = 0; act < (c === 0 ? 2 : 1); act++) {
        const l2 = act ? 1 - lane : lane;
        const r2 = l2 ? Math.min(levels - 1, r + 1) : Math.max(0, r - 1);
        if (!free[r2]) continue;
        let w2 = water;
        if (dewNow && (levels - 1 - r2) * move < WORLD.dewReach) w2 = Math.min(WORLD.waterMax, w2 + 1);
        if (bedNow) {
          if (r2 * move > WORLD.waterReach || w2 < 1) continue;
          w2 -= 1;
        }
        next[id(r2, l2, act ? wait : c2, w2)] = 1;
        alive = true;
      }
    }
    if (bedNow) bed++;
    if (dewNow) dew++;
    if (!alive) return Math.floor((theta - start.origin) / TAU) + 1;
    [now, next] = [next, now];
  }
  return bed === beds.length ? -1 : 0;
}

/** A game that starts at a given difficulty. */
export function atPlanet(make: () => GameState, planet: number): GameState {
  const s = make();
  while (s.planet < planet) {
    // Let the engine itself arrive at each planet, so nothing is set up by hand.
    tap(s);
    s.phase = 'playing';
    s.leaves = 3;
    s.travel = WORLD.travelTime;
    s.rocks = [];
    s.dews = [];
    if (s.planetStars.length > 3) s.planetStars = [];
    while (s.travel > 0) advance(s, TICK);
  }
  s.phase = 'ready';
  s.lane = 0;
  s.r = WORLD.lowR;
  s.water = WORLD.waterMax;
  return s;
}

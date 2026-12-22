import { DEW_VIEWS, LAYOUTS, ROCK_VIEWS, STEP, TAU, WORLD, bedAngle, layoutFor, omegaFor, requiredWindow } from './config';
import { nextSeed, seedToFloat } from './rng';

/*
 * Pure game rules: no React, no timers, no randomness outside the seed. Functions change the state
 * object in place and are worklets, so they run on the UI thread in the app and as plain functions
 * in tests. Helpers must appear above the functions that call them (the worklet compiler needs it).
 *
 * The craft's angle `theta` only ever grows, so an angle also says when something will be met.
 */
export type Phase = 'ready' | 'playing' | 'paused' | 'over' | 'done';
export type Mode = 'trip' | 'tutorial';
/** 0 = low orbit, 1 = high orbit. */
export type Lane = 0 | 1;
export type DewKind = 'dew' | 'bubble' | 'breeze';

export interface Rock {
  id: number; slot: number;
  /** Angle at which the craft meets it, and the orbit it will be in by then. */
  at: number; lane: Lane;
  /** Share of the craft's speed at which it drifts. 0 = still. */
  drift: number;
  /** Starts in the other orbit and hops across well before it is met. */
  hops: boolean;
  passed: boolean; broken: boolean;
}
export interface Dew { id: number; slot: number; at: number; kind: DewKind; taken: boolean }

export type GameEvent =
  | 'start' | 'up' | 'down' | 'dew' | 'water' | 'bloom' | 'dry' | 'missed' | 'bump' | 'popped' | 'bubble' | 'breeze' | 'closeCall'
  | 'lap' | 'cleanLap' | 'planet' | 'arrive' | 'lesson' | 'dodged' | 'rest' | 'done';

export interface GameState {
  phase: Phase; mode: Mode; easy: boolean;
  time: number; carry: number;
  theta: number; omega: number; r: number; lane: Lane;
  /** Seconds since the last change of orbit. */
  sinceTap: number;
  /** Planets finished this trip; also the difficulty of the current one. */
  planet: number;
  layout: number;
  /** Angle at which the craft arrived; beds are measured from here. */
  origin: number;
  growth: number[];
  /** Next bed to be passed, counted over all laps, and whether it was watered on this pass. */
  nextBed: number; wet: boolean; warned: boolean;
  lap: number; lapClean: boolean; cleanLaps: number;
  /** Counts down while flying to the next planet. */
  travel: number;
  water: number; refill: number; leaves: number;
  bubble: number; breeze: number; safe: number;
  rocks: Rock[]; dews: Dew[];
  /** Next stretch (gap and the group after it) to fill. */
  nextGap: number; spawnedRocks: number; spawnedDews: number;
  score: number; dewCount: number; watered: number; blooms: number; chain: number; bestChain: number; closeCalls: number; perfects: number;
  /** Clean laps over the whole trip. */
  cleanTotal: number;
  /** Stars earned on each planet finished this trip. */
  planetStars: number[];
  revivesUsed: number;
  lesson: number; lessonCount: number;
  rng: number;
}

function random(s: GameState): number {
  'worklet';
  s.rng = nextSeed(s.rng);
  return seedToFloat(s.rng);
}
export function laneR(lane: Lane): number {
  'worklet';
  return lane === 0 ? WORLD.lowR : WORLD.highR;
}
export function multiplier(s: GameState): number {
  'worklet';
  return Math.min(WORLD.maxMultiplier, 1 + Math.floor(s.chain / WORLD.chainStep));
}

/** Where a rock is while the craft is at `theta`. */
export function rockAngle(k: Rock, theta: number): number {
  'worklet';
  return k.at + k.drift * (theta - k.at);
}
export function rockRadius(k: Rock, theta: number, omega: number): number {
  'worklet';
  const end = laneR(k.lane);
  if (!k.hops) return end;
  const left = (k.at - theta) / omega;
  const p = Math.max(0, Math.min(1, (WORLD.hopFrom - left) / (WORLD.hopFrom - WORLD.hopTo)));
  const start = laneR(k.lane === 0 ? 1 : 0);
  return start + (end - start) * p * p * (3 - 2 * p);
}
export function distance(r1: number, a1: number, r2: number, a2: number): number {
  'worklet';
  return Math.sqrt(Math.max(0, r1 * r1 + r2 * r2 - 2 * r1 * r2 * Math.cos(a1 - a2)));
}
export function touches(s: GameState, k: Rock): boolean {
  'worklet';
  // A rock for the next lap can share the craft's angle on screen before it has appeared: it is not here yet.
  if (k.broken || k.at - s.theta > 1.5) return false;
  return distance(s.r, s.theta, rockRadius(k, s.theta, s.omega), rockAngle(k, s.theta)) < WORLD.touch;
}

export function groupOf(layout: number, n: number): { start: number; end: number; first: number; last: number } {
  'worklet';
  const l = LAYOUTS[layout];
  const pitch = TAU / l.groups;
  const half = ((l.size - 1) / 2) * l.gap;
  const centre = (n + 0.5) * pitch;
  return { start: centre - pitch + half, end: centre - half, first: centre - half, last: centre + half };
}

function addDew(s: GameState, at: number, kind: DewKind): void {
  'worklet';
  const n = s.spawnedDews++;
  s.dews.push({ id: n + 1, slot: n % DEW_VIEWS, at, kind, taken: false });
}
function addRock(s: GameState, at: number, lane: Lane, drift: number, hops: boolean): void {
  'worklet';
  const n = s.spawnedRocks++;
  s.rocks.push({ id: n + 1, slot: n % ROCK_VIEWS, at, lane, drift, hops, passed: false, broken: false });
}

/** Half of the angle over which a rock blocks its orbit, as the craft experiences it. */
export function blocked(lane: Lane, drift: number): number {
  'worklet';
  return WORLD.touch / laneR(lane) / (1 - drift);
}
/** Angle flown while the craft leaves one orbit far enough to clear a rock in it. */
function clearing(omega: number): number {
  'worklet';
  return ((WORLD.touch + 1) / WORLD.switchSpeed) * omega;
}
/** Angle after a tap by which the craft has reached its new orbit well enough to water or gather. */
function settling(omega: number, reach: number): number {
  'worklet';
  return ((WORLD.highR - WORLD.lowR - reach) / WORLD.switchSpeed) * omega;
}

/** The tighter of the two tap windows (up before a low rock, down after it), as an angle. */
function freedom(low: number, drift: number, clear: number, from: number, back: number): number {
  'worklet';
  return Math.min(low - blocked(0, drift) - clear - from, back - (low + blocked(0, drift) - clear));
}

function tutorialGap(s: GameState, n: number): void {
  'worklet';
  const g = groupOf(s.layout, n);
  const a = s.origin + g.start;
  const len = g.end - g.start;
  if (s.lesson === 0) {
    for (let i = 1; i <= 4; i++) addDew(s, a + (len * i) / 5, 'dew');
  } else if (s.lesson === 1 || n % 2 === 0) {
    for (const f of [0.4, 0.5, 0.6]) addDew(s, a + len * f, 'dew');
    if (s.lesson >= 2) addRock(s, a + len * 0.5, 0, 0, false);
  } else {
    addRock(s, a + len * 0.5, 1, 0, false);
  }
}

/**
 * Fills one bare stretch and the group of beds after it. Everything is placed around a route that
 * is known to work: low over the beds, high past low rocks. Each rock must leave the route's taps at least
 * `requiredWindow` seconds of freedom, and the dew on the route pays for the beds that follow.
 */
function fillGap(s: GameState, n: number): void {
  'worklet';
  const l = LAYOUTS[s.layout];
  const g = groupOf(s.layout, n);
  const w = s.omega;
  const need = requiredWindow(s.planet, s.easy) * w;
  const clear = clearing(w);
  const level = Math.min(1, s.planet / 8);
  const a = s.origin + g.start;
  const b = s.origin + g.end;
  const lap = Math.floor(n / l.groups);
  const inLap = n % l.groups;

  // A power-up now and then takes the place of one dew drop (it also carries water).
  const power: DewKind = s.planet > 0 && lap === 1 && inLap === (s.planet * 7) % l.groups ? (s.planet % 2 === 1 ? 'bubble' : 'breeze') : 'dew';

  if (n > 0) {
    // How early the route may leave the last bed, and how late it may be back for the next one.
    const from = a - WORLD.waterAngle / 2;
    const back = b + WORLD.waterAngle / 2 - settling(w, WORLD.waterReach);
    // Where a low rock leaves equal time before and after it.
    const even = (from + back) / 2 + clear;
    let low = even;
    let guard = 0;
    let guardLane = false;
    const wide = g.end - g.start > 1.5;
    if (wide && s.planet > 0 && random(s) < 0.4 + 0.5 * level) {
      // A weave: one rock in each orbit. Which comes first is a coin toss.
      const apart = need + blocked(0, 0) + blocked(1, 0) + 0.03;
      const first = random(s) < 0.5;
      const lead = from + need + clear + blocked(0, 0) + 0.02;
      if (first) {
        guard = a + Math.max(0.3, blocked(1, 0) + 0.12);
        low = guard + apart;
      } else {
        low = Math.max(lead, a + 0.42);
        guard = low + apart;
      }
      guardLane = first ? low + blocked(0, 0) - clear + need <= back : guard + blocked(1, 0) <= b;
      if (!guardLane) low = even;
    }
    if (guardLane) addRock(s, guard, 1, 0, s.planet >= 4 && random(s) < 0.35 * level + 0.1);

    // Every lap has at least one low rock, so staying low is never enough.
    const must = guardLane || inLap === 1 + ((s.planet + lap) % (l.groups - 1)); // stretch 0 is empty on arrival
    if (must || random(s) < (s.easy ? 0.3 : 0.45 + 0.5 * level)) {
      let drift = s.planet >= 2 && !guardLane && random(s) < 0.6 ? (random(s) < 0.5 ? -0.18 : 0.16) : 0;
      if (drift !== 0 && freedom(low, drift, clear, from, back) < need) drift = 0;
      if (guardLane || freedom(low, 0, clear, from, back) >= need) {
        addRock(s, low, 0, drift, s.planet >= 3 && random(s) < 0.45 * level);
        // Two in a row where there is room: a longer stay up high.
        const twin = low + 0.34;
        if (wide && !guardLane && drift === 0 && s.planet >= 2 && random(s) < 0.5 && twin + blocked(0, 0) - clear + need <= back) addRock(s, twin, 0, 0, false);
      }
    }
    const room = 0.2;
    for (let i = 0; i < l.size; i++) {
      addDew(s, low + (i - (l.size - 1) / 2) * room * (l.size > 3 ? 0.85 : 1), i === Math.floor(l.size / 2) ? power : 'dew');
    }
  }

  // A high rock above the beds: do not linger up there.
  const centre = s.origin + (g.first + g.last) / 2;
  const mustHigh = inLap === (s.planet * 2 + lap + 1) % l.groups;
  if ((s.planet > 0 || lap > 0) && (mustHigh || random(s) < (s.easy ? 0.15 : 0.25 + 0.6 * level))) {
    addRock(s, centre, 1, s.planet >= 2 && random(s) < 0.4 ? 0.12 : 0, s.planet >= 4 && random(s) < 0.4);
  }
}

function fill(s: GameState): void {
  'worklet';
  while (s.origin + groupOf(s.layout, s.nextGap).start < s.theta + WORLD.aheadPlaced) {
    if (s.mode === 'tutorial') tutorialGap(s, s.nextGap);
    else fillGap(s, s.nextGap);
    s.nextGap += 1;
  }
}

/** Starts a bare planet with the craft arriving at angle `origin`. */
function settle(s: GameState, origin: number): void {
  'worklet';
  s.layout = layoutFor(s.planet, s.mode === 'tutorial');
  s.omega = s.mode === 'tutorial' ? 0.85 : omegaFor(s.planet, s.easy);
  s.origin = origin;
  const l = LAYOUTS[s.layout];
  s.growth = [];
  for (let i = 0; i < l.groups * l.size; i++) s.growth.push(s.mode === 'tutorial' ? 1 : 0);
  s.nextBed = 0;
  s.wet = false;
  s.warned = false;
  s.lap = 0;
  s.lapClean = true;
  s.cleanLaps = 0;
  s.nextGap = 0;
}

export function createGame(options: { seed: number; mode?: Mode; easy?: boolean }): GameState {
  'worklet';
  const mode = options.mode ?? 'trip';
  const s: GameState = {
    phase: 'ready', mode, easy: options.easy ?? false, time: 0, carry: 0,
    theta: -Math.PI / 2, omega: 1, r: WORLD.lowR, lane: 0, sinceTap: 9,
    planet: 0, layout: 0, origin: 0, growth: [], nextBed: 0, wet: false, warned: false, lap: 0, lapClean: true, cleanLaps: 0, travel: 0,
    water: mode === 'tutorial' ? 0 : WORLD.waterMax, refill: 0, leaves: WORLD.leaves, bubble: 0, breeze: 0, safe: 0,
    rocks: [], dews: [], nextGap: 0, spawnedRocks: 0, spawnedDews: 0,
    score: 0, dewCount: 0, watered: 0, blooms: 0, chain: 0, bestChain: 0, closeCalls: 0, perfects: 0, cleanTotal: 0, planetStars: [], revivesUsed: 0,
    lesson: 0, lessonCount: 0, rng: options.seed >>> 0,
  };
  settle(s, s.theta);
  fill(s);
  return s;
}

/** The only control: change orbit. The first tap just starts the flight. */
export function tap(s: GameState): GameEvent[] {
  'worklet';
  if (s.phase === 'ready') {
    s.phase = 'playing';
    return ['start'];
  }
  if (s.phase !== 'playing') return [];
  s.lane = s.lane === 0 ? 1 : 0;
  s.sinceTap = 0;
  return [s.lane === 1 ? 'up' : 'down'];
}
export function pause(s: GameState): void {
  'worklet';
  if (s.phase === 'playing') s.phase = 'paused';
}
export function resume(s: GameState): void {
  'worklet';
  if (s.phase === 'paused') {
    s.phase = 'playing';
    s.carry = 0;
  }
}

/** Moves the tutorial on, and lays out the new lesson a little way ahead. */
function advanceLesson(s: GameState, need: number, events: GameEvent[]): void {
  'worklet';
  s.lessonCount += 1;
  if (s.lessonCount < need) return;
  s.lesson += 1;
  s.lessonCount = 0;
  let n = 0;
  while (s.origin + groupOf(s.layout, n).start < s.theta + 1) n++;
  const from = s.origin + groupOf(s.layout, n).start;
  s.nextGap = n;
  s.rocks = s.rocks.filter((k) => k.at < from);
  s.dews = s.dews.filter((d) => d.at < from);
  events.push('lesson');
}

function finishPlanet(s: GameState, events: GameEvent[]): void {
  'worklet';
  if (s.mode === 'tutorial') {
    s.phase = 'done';
    events.push('done');
    return;
  }
  // The last lap ends at its last bed, so judge it here.
  if (s.lapClean) {
    s.cleanLaps += 1;
    s.cleanTotal += 1;
  }
  const laps = s.lap + 1;
  const stars = laps === WORLD.growth && s.cleanLaps === WORLD.growth ? 3 : laps <= WORLD.growth + 2 ? 2 : 1;
  if (stars === 3) s.perfects += 1;
  s.planetStars.push(stars);
  s.score += 100 + 50 * stars;
  s.leaves = Math.min(WORLD.leaves, s.leaves + 1);
  s.rocks = [];
  s.dews = [];
  s.travel = WORLD.travelTime;
  events.push('planet');
}

function passBeds(s: GameState, events: GameEvent[]): void {
  'worklet';
  const count = s.growth.length;
  const bed = s.nextBed % count;
  const at = s.origin + Math.floor(s.nextBed / count) * TAU + bedAngle(s.layout, bed);
  if (s.theta < at - WORLD.waterAngle) return;
  const cap = s.mode === 'tutorial' && s.lesson < 3 ? WORLD.growth - 1 : WORLD.growth;
  const thirsty = s.growth[bed] < WORLD.growth;
  if (thirsty && !s.wet && s.r <= WORLD.lowR + WORLD.waterReach) {
    if (s.water >= 1) {
      s.wet = true;
      s.water -= 1;
      s.growth[bed] = Math.min(cap, s.growth[bed] + 1);
      s.watered += 1;
      s.chain += 1;
      s.bestChain = Math.max(s.bestChain, s.chain);
      s.score += 10 * multiplier(s);
      events.push('water');
      if (s.mode === 'tutorial' && s.lesson === 1) advanceLesson(s, 3, events);
      if (s.growth[bed] === WORLD.growth) {
        s.blooms += 1;
        s.score += 20 * multiplier(s);
        events.push('bloom');
        if (s.growth.every((x) => x === WORLD.growth)) {
          finishPlanet(s, events);
          return;
        }
      }
    } else if (!s.warned) {
      s.warned = true;
      events.push('dry');
    }
  }
  if (s.theta <= at + WORLD.waterAngle) return;
  if (thirsty && !s.wet) {
    s.lapClean = false;
    s.chain = 0;
    events.push('missed');
  }
  s.wet = false;
  s.warned = false;
  s.nextBed += 1;
}

function bump(s: GameState, k: Rock, events: GameEvent[]): void {
  'worklet';
  k.broken = true;
  s.safe = WORLD.safeTime;
  if (s.bubble > 0) {
    s.bubble = 0;
    events.push('popped');
    return;
  }
  s.chain = 0;
  s.lapClean = false;
  events.push('bump');
  if (s.mode === 'tutorial') return;
  s.water = Math.max(0, s.water - (s.easy ? 1 : 2));
  if (s.easy) return;
  s.leaves -= 1;
  if (s.leaves <= 0) {
    s.phase = 'over';
    events.push('rest');
  }
}

function tick(s: GameState, events: GameEvent[]): void {
  'worklet';
  s.time += STEP;
  s.sinceTap += STEP;
  s.safe = Math.max(0, s.safe - STEP);
  s.theta += s.omega * STEP;
  const goal = laneR(s.lane);
  const move = WORLD.switchSpeed * STEP;
  s.r = Math.abs(goal - s.r) <= move ? goal : s.r + (goal > s.r ? move : -move);

  if (s.travel > 0) {
    const before = s.travel;
    s.travel = Math.max(0, s.travel - STEP);
    const half = WORLD.travelTime / 2;
    if (before > half && s.travel <= half) {
      if (s.easy && s.planetStars.length >= WORLD.easyPlanets) {
        s.phase = 'done';
        events.push('done');
        return;
      }
      s.planet += 1;
      settle(s, 0);
      s.origin = s.theta + s.omega * half;
      s.water = WORLD.waterMax;
      fill(s); // the new sky is visible well before anything in it can be met
      events.push('arrive');
    }
    return;
  }
  s.bubble = Math.max(0, s.bubble - STEP);
  s.breeze = Math.max(0, s.breeze - STEP);
  if (s.easy) {
    s.refill += STEP;
    if (s.refill >= WORLD.easyRefill) {
      s.refill = 0;
      s.water = Math.min(WORLD.waterMax, s.water + 1);
    }
  }

  for (const d of s.dews) {
    if (d.taken || d.at - s.theta > WORLD.breezeAngle) continue;
    const near = distance(s.r, s.theta, WORLD.highR, d.at) < WORLD.dewReach;
    if (!near && !(s.breeze > 0 && d.kind === 'dew' && Math.abs(d.at - s.theta) < WORLD.breezeAngle)) continue;
    d.taken = true;
    s.dewCount += 1;
    s.water = Math.min(WORLD.waterMax, s.water + 1);
    s.score += 2 * multiplier(s);
    if (d.kind === 'bubble') s.bubble = WORLD.bubbleTime;
    if (d.kind === 'breeze') s.breeze = WORLD.breezeTime;
    events.push(d.kind);
    if (s.mode === 'tutorial' && s.lesson === 0) {
      advanceLesson(s, 3, events);
      break; // the list of dew has just been rebuilt
    }
  }

  for (const k of s.rocks) {
    if (k.passed) continue;
    if (s.safe <= 0 && touches(s, k)) {
      bump(s, k, events);
      if (s.phase !== 'playing') return;
    }
    if (s.theta > k.at) {
      // On drawing level with the rock: was it a late escape from the rock's orbit?
      if (!k.broken && s.theta - s.omega * STEP <= k.at && s.lane !== k.lane && s.sinceTap < WORLD.closeTime) {
        s.closeCalls += 1;
        s.score += 10 * multiplier(s);
        events.push('closeCall');
      }
      if (s.theta > k.at + 0.3) {
        k.passed = true;
        events.push('dodged');
        if (s.mode === 'tutorial' && s.lesson === 2 && !k.broken) {
          advanceLesson(s, 3, events);
          break;
        }
      }
    }
  }

  passBeds(s, events);
  if (s.phase !== 'playing' || s.travel > 0) return;
  if (s.theta >= s.origin + (s.lap + 1) * TAU) {
    if (s.lapClean) {
      s.cleanLaps += 1;
      s.cleanTotal += 1;
      s.score += 50 * multiplier(s);
    }
    events.push(s.lapClean ? 'cleanLap' : 'lap');
    s.lap += 1;
    s.lapClean = true;
  }
  if (s.rocks.length > 0 && s.rocks[0].at < s.theta - 1) s.rocks = s.rocks.filter((k) => k.at >= s.theta - 1);
  if (s.dews.length > 0 && s.dews[0].at < s.theta - 1) s.dews = s.dews.filter((d) => d.at >= s.theta - 1);
  fill(s);
}

/** Advances by a frame's worth of real time in fixed steps and returns what happened. */
export function advance(s: GameState, dt: number): GameEvent[] {
  'worklet';
  const events: GameEvent[] = [];
  if (s.phase !== 'playing') return events;
  s.carry += Math.min(dt, 0.1); // a long hitch slows the game down rather than skipping ahead
  while (s.carry >= STEP && s.phase === 'playing') {
    s.carry -= STEP;
    tick(s, events);
  }
  return events;
}

/** One second chance per trip: two leaves return, the way ahead is cleared, and the game waits, paused. */
export function revive(s: GameState): boolean {
  'worklet';
  if (s.phase !== 'over' || s.revivesUsed >= 1) return false;
  s.revivesUsed += 1;
  s.leaves = 2;
  s.water = WORLD.waterMax;
  s.safe = WORLD.safeTime;
  for (const k of s.rocks) if (k.at < s.theta + s.omega * 1.5) k.broken = true;
  s.phase = 'paused';
  return true;
}

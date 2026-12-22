import { DEW_VIEWS, LAYOUTS, ROCK_VIEWS, STEP, TAU, WORLD, bedAngle, layoutFor, omegaFor, requiredWindow } from '../src/engine/config';
import { advance, createGame, groupOf, laneR, multiplier, pause, resume, revive, rockAngle, rockRadius, tap, touches, type GameEvent, type GameState, type Rock } from '../src/engine/game';
import { TICK, atPlanet, fly, pilot, solve, survey } from './helpers/pilot';

const count = (events: GameEvent[], e: GameEvent) => events.filter((x) => x === e).length;
const at = (planet: number, seed: number, easy = false) => atPlanet(() => createGame({ seed, easy }), planet);
const run = (s: GameState, secs: number) => {
  const out: GameEvent[] = [];
  for (let i = 0; i < Math.round(secs * 60); i++) out.push(...advance(s, 1 / 60));
  return out;
};
/** A flying game with nothing in the sky, away from any bed. */
const empty = (over: Partial<GameState> = {}) => {
  const s = createGame({ seed: 1 });
  tap(s);
  return Object.assign(s, { rocks: [], dews: [], nextGap: 1e6 }, over) as GameState;
};
const rock = (s: GameState, ahead: number, lane: 0 | 1, over: Partial<Rock> = {}) => {
  const k: Rock = { id: 1, slot: 0, at: s.theta + ahead, lane, drift: 0, hops: false, passed: false, broken: false, ...over };
  s.rocks.push(k);
  return k;
};

describe('fairness', () => {
  it('a perfect lap always exists: an independent solver finds one on every planet', () => {
    for (let planet = 0; planet < 16; planet++) for (let seed = 1; seed <= 5; seed++) {
      const stuck = solve(at(planet, seed), survey(at(planet, seed), 3), 3, 0.15);
      if (stuck !== -1) throw new Error(`planet ${planet + 1}, seed ${seed}: no perfect lap ${stuck}`);
    }
    for (let planet = 0; planet < WORLD.easyPlanets; planet++) for (let seed = 1; seed <= 5; seed++) {
      expect(solve(at(planet, seed, true), survey(at(planet, seed, true), 3), 3, 0.15)).toBe(-1);
    }
  }, 240000);

  it('every rock can be passed alone with the promised tap window', () => {
    // Fly up to each rock in its own orbit and see how many tap times get past it.
    for (let planet = 0; planet < 16; planet++) for (let seed = 1; seed <= 4; seed++) {
      const s = at(planet, seed);
      const { rocks } = survey(at(planet, seed), 3);
      for (const k of rocks.filter((q) => q.lane === 0)) {
        const g = [...Array(40).keys()].map((n) => groupOf(s.layout, n)).find((q) => s.origin + q.end > k.at)!;
        const start = s.origin + g.start;
        let ok = 0;
        for (let t = start; t < k.at; t += s.omega * STEP) {
          let r = WORLD.lowR;
          let hit = false;
          for (let th = t; th < k.at + 0.6 && !hit; th += s.omega * STEP) {
            r = Math.min(WORLD.highR, r + WORLD.switchSpeed * STEP);
            hit = Math.hypot(r - rockRadius(k, th, s.omega), 0) < 30 && touches({ ...s, theta: th, r } as GameState, k);
          }
          if (!hit) ok++;
        }
        // Up to half the bed's own watering angle may be used too, which this strict count leaves out.
        expect(ok * STEP + WORLD.waterAngle / 2 / s.omega + 2 * STEP).toBeGreaterThanOrEqual(requiredWindow(planet, false));
      }
    }
  });

  it('a pilot that sees only the screen finishes 12 planets without a bump, with three stars on each', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = createGame({ seed });
      const events = fly(s, pilot(0, seed), (g) => g.planetStars.length >= 12);
      if (events.includes('bump') || events.includes('missed')) throw new Error(`seed ${seed}: slipped on planet ${s.planet + 1}`);
      expect(s.planetStars).toEqual(Array(12).fill(3));
    }
  }, 120000);

  it('is forgiving: 100 ms of timing error either way still gets most pilots past ten planets', () => {
    let finished = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const s = createGame({ seed });
      fly(s, pilot(0.1, seed), (g) => g.planetStars.length >= 10);
      if (s.planetStars.length >= 10) finished++;
    }
    expect(finished).toBeGreaterThanOrEqual(57);
  }, 120000);

  it('nothing can be touched before it is on screen, and there is time to react', () => {
    for (let planet = 0; planet < 16; planet++) for (let seed = 1; seed <= 6; seed++) {
      const s = at(planet, seed);
      expect(WORLD.aheadSeen / s.omega).toBeGreaterThan(2.5);
      const { rocks } = survey(s, 2);
      for (const k of rocks) {
        // A new planet's rocks are drawn while the craft is still arriving.
        expect((k.at - s.origin) / s.omega + WORLD.travelTime / 2).toBeGreaterThan(1.8);
        // Hopping rocks have settled at least 1.1 s before they are met.
        const settled = k.at - s.omega * 1.15;
        expect(rockRadius(k, settled, s.omega)).toBeCloseTo(laneR(k.lane), 0);
      }
    }
    // A rock one full lap ahead shares the craft's angle, but is not there yet.
    const s = empty();
    rock(s, TAU, 0);
    expect(touches(s, s.rocks[0])).toBe(false);
  });

  it('neither orbit is ever safe for a whole lap, and never both blocked at once', () => {
    for (let planet = 0; planet < 16; planet++) for (let seed = 1; seed <= 6; seed++) {
      const s = at(planet, seed);
      const { rocks } = survey(at(planet, seed), 3);
      for (let lap = planet === 0 ? 1 : 0; lap < 2; lap++) {
        const here = rocks.filter((k) => k.at > s.origin + lap * TAU + 0.5 && k.at < s.origin + (lap + 1) * TAU + 0.5);
        expect(here.some((k) => k.lane === 1)).toBe(true);
        expect(here.some((k) => k.lane === 0)).toBe(true);
      }
      for (const a of rocks) for (const b of rocks) if (a.lane !== b.lane) expect(Math.abs(a.at - b.at)).toBeGreaterThan(0.3);
    }
  });

  it('never needs more rocks or dew on screen than there are views', () => {
    for (let planet = 0; planet < 16; planet++) for (let seed = 1; seed <= 4; seed++) {
      const s = at(planet, seed);
      tap(s);
      for (let i = 0; i < 120 * 14; i++) {
        s.safe = 9;
        s.growth.fill(0);
        advance(s, TICK);
        expect(new Set(s.rocks.map((k) => k.slot)).size).toBe(s.rocks.length);
        expect(new Set(s.dews.map((d) => d.slot)).size).toBe(s.dews.length);
        expect(s.rocks.length <= ROCK_VIEWS && s.dews.length <= DEW_VIEWS).toBe(true);
      }
    }
  });
});

describe('flight', () => {
  it('a tap changes orbit in under a fifth of a second, and can be taken back midway', () => {
    const s = empty();
    expect(tap(s)).toEqual(['up']);
    run(s, 0.2);
    expect(s.r).toBe(WORLD.highR);
    tap(s); run(s, 0.05); tap(s); run(s, 0.1);
    expect(s.r).toBe(WORLD.highR);
  });
  it('the first tap only starts the trip', () => {
    const s = createGame({ seed: 1 });
    expect(run(s, 1)).toEqual([]);
    expect(tap(s)).toEqual(['start']);
    expect(s.lane).toBe(0);
  });
  it('replays identically from a seed, whatever the frame rate', () => {
    const go = (fps: number) => { const s = createGame({ seed: 42 }); tap(s); for (let i = 0; i < fps * 3; i++) { if (i === fps) tap(s); advance(s, 1 / fps); } return s; };
    expect(Math.abs(go(30).theta - go(120).theta)).toBeLessThan(0.03);
    expect(go(60)).toEqual(go(60));
    expect(createGame({ seed: 7 })).not.toEqual(createGame({ seed: 8 }));
  });
  it('a long stall does not skip the player into a rock', () => {
    const s = empty(); const t = s.theta; advance(s, 30);
    expect(s.theta - t).toBeLessThan(0.2);
  });
  it('speeds up from planet to planet, but never mid-planet, and Easy never does', () => {
    expect(omegaFor(3, false)).toBeGreaterThan(omegaFor(0, false));
    expect(omegaFor(99, false)).toBe(1.6);
    expect(omegaFor(4, true)).toBe(omegaFor(0, true));
  });
  it('lays beds out without overlap', () => {
    LAYOUTS.forEach((l, i) => {
      const beds = Array.from({ length: l.groups * l.size }, (_, b) => bedAngle(i, b));
      for (let b = 1; b < beds.length; b++) expect(beds[b] - beds[b - 1]).toBeGreaterThan(0.4);
      expect(beds[beds.length - 1]).toBeLessThan(TAU);
    });
    expect([...Array(30).keys()].every((p) => layoutFor(p, false) < 4)).toBe(true);
  });
});

describe('watering and growing', () => {
  /** Beds of the first planet sit in pairs; the first pair is 47° after arrival. */
  it('waters a bed from the low orbit and uses one drop', () => {
    const s = empty();
    const events = run(s, 1);
    expect(count(events, 'water')).toBe(1);
    expect(s).toMatchObject({ water: WORLD.waterMax - 1, score: 10, watered: 1 });
    expect(s.growth[0]).toBe(1);
  });
  it('flying over a thirsty bed in the high orbit misses it, breaks the chain and the clean lap', () => {
    const s = empty({ lane: 1, r: WORLD.highR, chain: 9 });
    expect(run(s, 1.1)).toContain('missed');
    expect(s).toMatchObject({ chain: 0, lapClean: false, watered: 0 });
  });
  it('an empty can says so once per bed and waters nothing', () => {
    const s = empty({ water: 0 });
    const events = run(s, 1.1);
    expect(count(events, 'dry')).toBe(1);
    expect(s.watered).toBe(0);
  });
  it('dew fills the can up to the top and is counted', () => {
    const s = empty({ lane: 1, r: WORLD.highR, water: 5 });
    [0.1, 0.3].forEach((d, i) => s.dews.push({ id: i, slot: i, at: s.theta + d, kind: 'dew', taken: false }));
    expect(count(run(s, 0.5), 'dew')).toBe(2);
    expect(s).toMatchObject({ water: WORLD.waterMax, dewCount: 2 });
  });
  it('the breeze gathers dew from the low orbit; without it that dew is out of reach', () => {
    for (const breeze of [0, 5]) {
      const s = empty({ water: 0, breeze });
      s.dews.push({ id: 1, slot: 0, at: s.theta + 0.3, kind: 'dew', taken: false });
      run(s, 0.6);
      expect(s.dewCount).toBe(breeze ? 1 : 0);
    }
  });
  it('three waterings open a flower, and the last flower finishes the planet and brings the next', () => {
    const s = empty();
    s.growth = s.growth.map((_, i) => (i === 0 ? 2 : 3));
    s.leaves = 2;
    const events = run(s, 1);
    expect(events).toEqual(expect.arrayContaining(['water', 'bloom', 'planet']));
    expect(s).toMatchObject({ leaves: 3, blooms: 1 });
    expect(run(s, WORLD.travelTime)).toContain('arrive');
    expect(s.planet).toBe(1);
    expect(s.growth.every((g) => g === 0)).toBe(true);
    expect(s.water).toBe(WORLD.waterMax);
  });
  it('gives three stars for three clean laps, two for a quick recovery, one for getting there', () => {
    const finish = (lap: number, cleanLaps: number, lapClean: boolean) => {
      const s = empty({ cleanLaps, lapClean });
      s.lap = lap; s.origin -= lap * TAU; s.nextBed = lap * s.growth.length;
      s.growth = s.growth.map((_, i) => (i === 0 ? 2 : 3));
      run(s, 1);
      return s.planetStars;
    };
    expect(finish(2, 2, true)).toEqual([3]);
    expect(finish(2, 1, true)).toEqual([2]);
    expect(finish(4, 0, false)).toEqual([2]);
    expect(finish(5, 5, true)).toEqual([1]);
  });
  it('watering in a row raises the multiplier to its limit', () => {
    expect(multiplier(empty({ chain: 7 }))).toBe(1);
    expect(multiplier(empty({ chain: 8 }))).toBe(2);
    expect(multiplier(empty({ chain: 900 }))).toBe(WORLD.maxMultiplier);
  });
});

describe('rocks, leaves and power-ups', () => {
  it('a bump costs one leaf and two drops, and the trip rests when the leaves are gone', () => {
    const s = empty();
    for (const left of [2, 1, 0]) {
      s.rocks = []; s.safe = 0; s.water = 6; rock(s, 0.3, 0);
      const events = run(s, 0.35);
      expect(count(events, 'bump')).toBe(1);
      expect(s.leaves).toBe(left);
    }
    expect(s.phase).toBe('over');
    expect(run(s, 1)).toEqual([]);
  });
  it('rocks in the other orbit never touch', () => {
    const s = empty(); rock(s, 0.4, 1);
    expect(run(s, 1)).not.toContain('bump');
  });
  it('a bubble takes one bump, then pops; it also runs out', () => {
    const s = empty({ bubble: 5 }); rock(s, 0.3, 0);
    expect(run(s, 0.5)).toContain('popped');
    expect(s).toMatchObject({ leaves: 3, bubble: 0 });
    const t = empty({ bubble: 1 }); run(t, 1.1);
    expect(t.bubble).toBe(0);
  });
  it('drifting and hopping rocks end up exactly where they were promised', () => {
    const s = empty();
    const k = rock(s, 3, 0, { drift: 0.16, hops: true });
    expect(rockAngle(k, k.at)).toBeCloseTo(k.at);
    expect(rockRadius(k, s.theta, 1)).toBe(WORLD.highR);
    expect(rockRadius(k, k.at, 1)).toBe(WORLD.lowR);
  });
  it('leaving a rock\'s orbit at the last moment is a close call, once; leaving early is not', () => {
    const late = empty(); rock(late, 0.32, 0); tap(late);
    expect(count(run(late, 0.6), 'closeCall')).toBe(1);
    const early = empty(); rock(early, 0.7, 0); tap(early);
    expect(run(early, 1)).not.toContain('closeCall');
  });
});

describe('easy mode', () => {
  it('cannot be lost: a trip nobody steers still finishes its five planets', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = createGame({ seed, easy: true });
      const events = fly(s, () => [], () => false, 900);
      expect(s.phase).toBe('done');
      expect(s.planetStars).toHaveLength(WORLD.easyPlanets);
      expect(events).not.toContain('rest');
    }
  });
  it('does what the settings text says: slower, fewer rocks, no lost leaves, a can that refills', () => {
    expect(omegaFor(0, true)).toBeLessThan(omegaFor(0, false));
    const rocks = (easy: boolean) => [1, 2, 3, 4, 5, 6].reduce((n, seed) => n + survey(at(3, seed, easy), 3).rocks.length, 0);
    expect(rocks(true)).toBeLessThan(rocks(false));
    const s = empty({ easy: true, water: 0 }); rock(s, 0.3, 0); run(s, 0.6);
    expect(s.leaves).toBe(3);
    run(s, 0.7);
    expect(s.water + s.watered).toBeGreaterThan(0);
  });
});

describe('session', () => {
  it('pausing freezes everything', () => {
    const s = createGame({ seed: 2 }); tap(s); run(s, 0.5); pause(s);
    const frozen = JSON.stringify(s);
    run(s, 5); tap(s);
    expect(JSON.stringify(s)).toBe(frozen);
    resume(s); run(s, 0.1);
    expect(JSON.stringify(s)).not.toBe(frozen);
  });
  it('continues once, paused, with two leaves and a clear path', () => {
    const s = empty({ phase: 'over', leaves: 0, water: 0 }); rock(s, 0.5, 0); rock(s, 0.5, 1);
    expect(revive(s)).toBe(true);
    expect(s).toMatchObject({ phase: 'paused', leaves: 2, water: WORLD.waterMax });
    resume(s);
    expect(run(s, 1.2)).not.toContain('bump');
    s.phase = 'over';
    expect(revive(s)).toBe(false);
  });
});

describe('tutorial', () => {
  it('cannot be failed: doing nothing never ends it', () => {
    const s = createGame({ seed: 1, mode: 'tutorial' }); tap(s); run(s, 60);
    expect(s).toMatchObject({ phase: 'playing', leaves: 3, lesson: 0 });
  });
  it('teaches dew, watering and rocks in turn, and finishes in about a minute', () => {
    const s = createGame({ seed: 1, mode: 'tutorial' });
    const events = fly(s, pilot(0.08, 3), () => false, 120);
    expect(s.phase).toBe('done');
    expect(count(events, 'lesson')).toBe(3);
    expect(s.time).toBeLessThan(75);
    expect(events).not.toContain('bump');
  });
  it('can be finished after bumping into rocks', () => {
    const s = createGame({ seed: 1, mode: 'tutorial' }); s.lesson = 2; s.water = 6;
    tap(s); s.rocks = []; rock(s, 0.4, 0);
    expect(run(s, 1)).toContain('bump');
    fly(s, pilot(0.05, 1), () => false, 120);
    expect(s.phase).toBe('done');
  });
});

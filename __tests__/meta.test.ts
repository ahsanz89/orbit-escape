import { MISSIONS, SKINS, activeMissions, addPlanet, chooseSkin, grownCount, planRoute, settleTrip, totalStars, type TripResult } from '../src/engine/meta';
import { GALAXY, PLANETS } from '../src/engine/planets';
import { DEFAULT_PROGRESS, load, sanitizeProgress, save, type KV } from '../src/storage/storage';

const none: TripResult = { score: 0, dew: 0, watered: 0, blooms: 0, planets: 0, perfects: 0, closeCalls: 0, bestChain: 0, cleanLaps: 0 };

it('banks a continued trip without paying twice', () => {
  const first = { ...none, score: 100, dew: 6 };
  const a = settleTrip(DEFAULT_PROGRESS, first);
  const b = settleTrip(a.progress, { ...first, score: 140, dew: 9 }, first);
  expect(b.progress).toMatchObject({ coins: 9, runs: 1, best: 140 });
});
it('pays each mission once and brings in the next one', () => {
  const run = { ...none, watered: 12 };
  const a = settleTrip(DEFAULT_PROGRESS, run);
  expect(a.completed.map((m) => m.id)).toEqual(['water10']);
  expect(a.progress.coins).toBe(10);
  expect(activeMissions(a.progress).map((m) => m.id)).toEqual(['planet1', 'dew15', 'lap2']);
  expect(settleTrip(a.progress, run).completed).toEqual([]);
  expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(MISSIONS.length);
});
it('keeps the best stars for each planet', () => {
  let p = addPlanet(DEFAULT_PROGRESS, { planet: 2, stars: 3 });
  p = addPlanet(p, { planet: 2, stars: 1 });
  expect(p.galaxy).toEqual({ hush: 3 });
  expect([grownCount(p), totalStars(p)]).toEqual([1, 3]);
});
it('a trip visits every planet once, new ones first, unless you choose where to start', () => {
  const p = addPlanet(addPlanet(DEFAULT_PROGRESS, { planet: 0, stars: 3 }), { planet: 1, stars: 1 });
  expect(planRoute(p).slice(0, 2)).toEqual([2, 3]);
  expect(planRoute(p).slice(-2)).toEqual([1, 0]);
  expect(planRoute(p, 0).slice(0, 2)).toEqual([0, 2]);
  expect(new Set(planRoute(p, 5)).size).toBe(PLANETS.length);
});
it('has distinct planets that do not overlap on the map', () => {
  expect(new Set(PLANETS.map((q) => q.id)).size).toBe(24);
  GALAXY.forEach((a, i) => GALAXY.forEach((b, j) => { if (i < j) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.21); }));
});
it('sells a can only when it can be afforded, then keeps it', () => {
  const cost = SKINS[1].cost;
  expect(chooseSkin({ ...DEFAULT_PROGRESS, coins: cost - 1 }, 1)).toBeNull();
  const p = chooseSkin({ ...DEFAULT_PROGRESS, coins: cost }, 1)!;
  expect(p).toMatchObject({ coins: 0, skin: 1, unlocked: [0, 1] });
  expect(chooseSkin(p, 0)).toMatchObject({ coins: 0, skin: 0 });
});
it('round-trips and survives damaged or older saves', async () => {
  const m = new Map<string, string>();
  const kv: KV = { get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v) };
  await save(kv, 'p', { ...DEFAULT_PROGRESS, coins: 9 });
  expect((await load(kv, 'p', DEFAULT_PROGRESS)).coins).toBe(9);
  m.set('p', '{oops');
  expect(await load(kv, 'p', DEFAULT_PROGRESS)).toEqual(DEFAULT_PROGRESS);
  expect(sanitizeProgress({ ...DEFAULT_PROGRESS, coins: -5, skin: 4, galaxy: [] as never })).toMatchObject({ coins: 0, skin: 0, galaxy: {} });
});

import { create, step, makeWave, setLane, laneFromX, pause, resume, dailySeed, pos } from '../src/engine/game';
import { O, LANE_SWITCH_TIME } from '../src/engine/config';

const at = (s: ReturnType<typeof create>, kind: any, lane = s.lane) => { s.phase = 'playing'; s.nextWave = 1e9; s.items.push({ id: 77, kind, lane, theta: s.theta + 0.02, omega: 0, r: s.r, done: false }); };

describe('determinism', () => {
  it('same seed -> same wave', () => { expect(makeWave(create(4))).toEqual(makeWave(create(4))); expect(makeWave(create(4))).not.toEqual(makeWave(create(5))); });
  it('daily seed', () => { expect(dailySeed(new Date('2026-12-02T00:00:00Z'))).toBe(20261202); });
});

describe('fairness', () => {
  it('every wave leaves a free lane carrying a collectible', () => {
    const s = create(9);
    for (let i = 0; i < 600; i++) { s.omega = O.startOmega + (i % 120) / 100; const w = makeWave(s);
      expect(w.filter((x) => x.kind === 'rock').length).toBeLessThanOrEqual(2); expect(w.some((x) => x.kind !== 'rock')).toBe(true); }
  });
  it('lead time and spacing allow switching lanes', () => {
    expect(O.minLeadTime).toBeGreaterThan(LANE_SWITCH_TIME * 3); expect(O.waveEvery).toBeGreaterThan(LANE_SWITCH_TIME * 3);
  });
  it('wave arrives >= minLeadTime ahead of the craft', () => {
    const s = create(2); const w = makeWave(s); expect((w[0].theta - s.theta) / s.omega).toBeGreaterThanOrEqual(O.minLeadTime - 1e-9);
  });
  it('drifting rocks stay slow', () => { const s = create(6); for (let i = 0; i < 300; i++) for (const r of makeWave(s)) expect(Math.abs(r.omega)).toBeLessThanOrEqual(0.12); });
  it('lanes fit the screen', () => { expect(O.cx + O.laneR[2] + O.rockR).toBeLessThan(O.width); });
  it('bot that moves to the free lane survives 90s', () => {
    const s = create(11); setLane(s, 1);
    for (let t = 0; t < 90 * 60 && s.phase !== 'over'; t++) {
      const next = s.items.filter((i) => !i.done && i.theta > s.theta - 0.5).sort((a, b) => a.theta - b.theta)[0];
      if (next) { const w = s.items.filter((i) => Math.abs(i.theta - next.theta) < 0.4); const free = w.find((i) => i.kind !== 'rock'); if (free && next.theta - s.theta > 0.6) setLane(s, free.lane); }
      step(s, 1 / 60);
    }
    expect(s.phase).toBe('playing'); expect(s.stars).toBeGreaterThan(20);
  });
});

describe('collisions and powerups', () => {
  it('rock on your lane ends the run', () => { const s = create(1); at(s, 'rock'); const ev = step(s, 0.001); expect(s.phase).toBe('over'); expect(ev[0].died).toBe(true); });
  it('rock on another lane is passed and scores', () => {
    const s = create(1); s.phase = 'playing'; s.nextWave = 1e9; s.items.push({ id: 1, kind: 'rock', lane: 2, theta: s.theta - 0.6, omega: 0, r: O.laneR[2], done: false });
    step(s, 0.001); expect(s.phase).toBe('playing'); expect(s.dodged).toBe(1); expect(s.score).toBe(2);
  });
  it('star collected +3', () => { const s = create(1); at(s, 'star'); step(s, 0.001); expect(s.stars).toBe(1); expect(s.score).toBe(3); });
  it('shield absorbs one rock', () => { const s = create(1); s.shield = 3; at(s, 'rock'); step(s, 0.001); expect(s.phase).toBe('playing'); expect(s.shield).toBe(0); });
  it('shield pickup sets timer; timer expires', () => { const s = create(1); at(s, 'shield'); step(s, 0.001); expect(s.shield).toBeGreaterThan(5.9); for (let i = 0; i < 400; i++) step(s, 1 / 60); expect(s.shield).toBe(0); });
  it('magnet collects nearby stars in other lanes', () => {
    const s = create(1); s.magnet = 5; s.phase = 'playing'; s.nextWave = 1e9; s.items.push({ id: 3, kind: 'star', lane: 2, theta: s.theta + 0.2, omega: 0, r: O.laneR[1] + 45, done: false });
    step(s, 0.001); expect(s.stars).toBe(1);
  });
});

describe('movement and lifecycle', () => {
  it('lane change is smooth and speed limited', () => { const s = create(1); setLane(s, 0); const r0 = s.r; step(s, 1 / 60); expect(r0 - s.r).toBeLessThanOrEqual(O.laneSpeed / 60 + 1e-6); expect(s.r).toBeGreaterThan(O.laneR[0]); });
  it('reaches target lane within switch time', () => { const s = create(1); setLane(s, 2); s.nextWave = 1e9; for (let i = 0; i < 60 * LANE_SWITCH_TIME + 2; i++) step(s, 1 / 60); expect(s.r).toBeCloseTo(O.laneR[2], 3); });
  it('laneFromX maps thirds and clamps', () => { expect(laneFromX(10, 360)).toBe(0); expect(laneFromX(180, 360)).toBe(1); expect(laneFromX(350, 360)).toBe(2); expect(laneFromX(999, 360)).toBe(2); });
  it('craft stays on a circle around the planet', () => { const s = create(1); const p = pos(s.theta, s.r); expect(Math.hypot(p.x - O.cx, p.y)).toBeCloseTo(s.r, 6); });
  it('pause freezes; large dt clamped', () => { const s = create(2); setLane(s, 2); step(s, 0.1); pause(s); const j = JSON.stringify(s); step(s, 1); expect(JSON.stringify(s)).toBe(j); resume(s); const t0 = s.theta; step(s, 10); expect(s.theta - t0).toBeLessThan(0.2); });
});

import { applyRun, buySkin } from '../src/engine/meta';
import { DEFAULT_PROGRESS } from '../src/storage/storage';
describe('meta', () => {
  it('records best, coins, missions', () => { const p = applyRun(DEFAULT_PROGRESS, { score: 130, stars: 16, dodged: 22 }); expect(p.best).toBe(130); expect(p.missions.stars15).toBe(15); expect(p.coins).toBe(20); });
  it('daily keeps endless best', () => { const p: any = applyRun(DEFAULT_PROGRESS, { score: 40, stars: 2, dodged: 3, daily: true, dailyKey: 20261202 }); expect(p.best).toBe(0); expect(p.dailyBest[20261202]).toBe(40); });
  it('skins need coins', () => { expect(buySkin(DEFAULT_PROGRESS, 1)).toBeNull(); expect(buySkin({ ...DEFAULT_PROGRESS, coins: 50 }, 1)!.skin).toBe(1); });
});

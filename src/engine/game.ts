import { createRng } from './rng';
import { O } from './config';

export type Kind = 'star' | 'rock' | 'shield' | 'magnet';
export interface Item { id: number; kind: Kind; lane: number; theta: number; omega: number; r: number; done: boolean }
export interface State {
  phase: 'ready' | 'playing' | 'paused' | 'over';
  time: number; omega: number; theta: number; r: number; lane: number;
  items: Item[]; score: number; stars: number; dodged: number; shield: number; magnet: number;
  nextWave: number; nextId: number; seed: number; calls: number; spawnedTheta: number; waves: number;
}
export interface Ev { star?: boolean; rock?: boolean; power?: Kind; dodged?: boolean; died?: boolean; shielded?: boolean }
const rnd = (s: State) => createRng(s.seed + s.calls++ * 7919)();
export const dailySeed = (d: Date) => d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
export const pos = (theta: number, r: number) => ({ x: O.cx + r * Math.cos(theta), y: r * Math.sin(theta) });

export function create(seed: number): State {
  return { phase: 'ready', time: 0, omega: O.startOmega, theta: -Math.PI / 2, r: O.laneR[1], lane: 1, items: [], score: 0, stars: 0, dodged: 0,
    shield: 0, magnet: 0, nextWave: 0.3, nextId: 1, seed, calls: 0, spawnedTheta: 0, waves: 0 };
}

/** A wave blocks at most 2 of 3 lanes with rocks, so a free lane always exists; the free lane carries a star. */
export function makeWave(s: State): Item[] {
  const theta = s.theta + s.omega * O.minLeadTime + 0.0; // lead time guarantees reaction window
  const free = Math.floor(rnd(s) * 3);
  const out: Item[] = [];
  for (let lane = 0; lane < 3; lane++) {
    const radius = O.laneR[lane];
    if (lane === free) {
      const roll = rnd(s);
      out.push({ id: s.nextId++, kind: roll < 0.07 ? 'shield' : roll < 0.12 ? 'magnet' : 'star', lane, theta, omega: 0, r: radius, done: false });
    } else if (rnd(s) < 0.45 + Math.min(0.3, (s.omega - O.startOmega) / 4)) {
      const mover = rnd(s) < 0.25 ? (rnd(s) < 0.5 ? -1 : 1) * 0.12 : 0; // slow drift only: <0.12 rad/s
      out.push({ id: s.nextId++, kind: 'rock', lane, theta, omega: mover, r: radius, done: false });
    }
  }
  s.waves++; return out;
}

export function setLane(s: State, lane: number) { s.lane = Math.max(0, Math.min(2, lane)); if (s.phase === 'ready') s.phase = 'playing'; }
export const pause = (s: State) => { if (s.phase === 'playing') s.phase = 'paused'; };
export const resume = (s: State) => { if (s.phase === 'paused') s.phase = 'playing'; };
export const laneFromX = (x: number, width: number) => Math.max(0, Math.min(2, Math.floor((x / width) * 3)));

export function step(s: State, dt: number): Ev[] {
  const evs: Ev[] = []; if (s.phase !== 'playing') return evs;
  dt = Math.min(dt, 1 / 30); s.time += dt;
  s.omega = Math.min(O.maxOmega, s.omega + O.omegaPerSec * dt); s.theta += s.omega * dt;
  s.shield = Math.max(0, s.shield - dt); s.magnet = Math.max(0, s.magnet - dt);
  const tr = O.laneR[s.lane], d = tr - s.r, m = O.laneSpeed * dt; s.r += Math.abs(d) <= m ? d : Math.sign(d) * m;
  s.nextWave -= dt; if (s.nextWave <= 0) { s.items.push(...makeWave(s)); s.nextWave += O.waveEvery; }
  const me = pos(s.theta, s.r);
  for (const it of s.items) {
    it.theta += it.omega * dt; if (it.done) continue;
    const p = pos(it.theta, it.r), dist = Math.hypot(p.x - me.x, p.y - me.y);
    if (it.kind === 'rock') {
      if (dist < O.craftR + O.rockR - O.forgiveness) {
        it.done = true;
        if (s.shield > 0) { s.shield = 0; evs.push({ shielded: true }); }
        else { s.phase = 'over'; evs.push({ died: true }); break; }
      } else if (s.theta - it.theta > 0.5) { it.done = true; s.dodged++; s.score += 2; evs.push({ dodged: true }); }
    } else {
      const pull = s.magnet > 0 && it.kind === 'star' && dist < O.magnetRange;
      if (dist < O.craftR + O.starR || pull) {
        it.done = true;
        if (it.kind === 'star') { s.stars++; s.score += 3; evs.push({ star: true }); }
        else if (it.kind === 'shield') { s.shield = O.shieldTime; evs.push({ power: 'shield' }); }
        else { s.magnet = O.magnetTime; evs.push({ power: 'magnet' }); }
      } else if (s.theta - it.theta > 0.5) it.done = true;
    }
  }
  s.items = s.items.filter((i) => s.theta - i.theta < 1.2);
  return evs;
}

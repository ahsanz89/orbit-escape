import type { Progress } from '../storage/storage';
export const SKINS = [
  { name: 'Scout', cost: 0, color: '#5CE1E6' }, { name: 'Flare', cost: 40, color: '#FF8A5B' },
  { name: 'Mint', cost: 80, color: '#7CE38B' }, { name: 'Nova', cost: 150, color: '#C792FF' },
];
export const MISSIONS = [
  { id: 'stars15', label: 'Collect 15 stars in one run', target: 15, key: 'stars' },
  { id: 'dodge20', label: 'Dodge 20 asteroids in one run', target: 20, key: 'dodged' },
  { id: 'score120', label: 'Score 120 in one run', target: 120, key: 'score' },
];
export function applyRun(p: Progress, r: { score: number; stars: number; dodged: number; daily?: boolean; dailyKey?: number }): Progress {
  const vals: Record<string, number> = r as any; const missions = { ...p.missions };
  for (const m of MISSIONS) missions[m.id] = Math.max(missions[m.id] ?? 0, Math.min(vals[m.key] ?? 0, m.target));
  const dailyBest = { ...((p as any).dailyBest ?? {}) };
  if (r.daily && r.dailyKey) dailyBest[r.dailyKey] = Math.max(dailyBest[r.dailyKey] ?? 0, r.score);
  return { ...p, best: r.daily ? p.best : Math.max(p.best, r.score), coins: p.coins + r.stars + Math.floor(r.dodged / 5), runs: p.runs + 1, missions, dailyBest } as Progress;
}
export function buySkin(p: Progress, i: number): Progress | null {
  if (p.unlocked.includes(i)) return { ...p, skin: i };
  if (p.coins < SKINS[i].cost) return null;
  return { ...p, coins: p.coins - SKINS[i].cost, unlocked: [...p.unlocked, i], skin: i };
}

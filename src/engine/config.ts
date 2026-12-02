export const O = {
  width: 360, cx: 180, laneR: [82, 120, 158] as const, craftR: 9, starR: 11, rockR: 14,
  laneSpeed: 380, // radial units/s; inner->outer (80 units) takes ~0.21s
  startOmega: 1.1, maxOmega: 2.3, omegaPerSec: 0.012, // rad/s
  minLeadTime: 1.0, // seconds between a wave spawning and the craft reaching it
  waveEvery: 1.15, // seconds between waves
  shieldTime: 6, magnetTime: 6, magnetRange: 80, forgiveness: 4,
};
export const LANE_SWITCH_TIME = (O.laneR[2] - O.laneR[0]) / O.laneSpeed;

import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/** Every effect is made by scripts/make_sounds.py. */
const FILES = {
  tap: require('../../assets/sounds/tap.wav'),
  up: require('../../assets/sounds/up.wav'),
  down: require('../../assets/sounds/down.wav'),
  dew: require('../../assets/sounds/dew.wav'),
  water: require('../../assets/sounds/water.wav'),
  bloom: require('../../assets/sounds/bloom.wav'),
  clean: require('../../assets/sounds/clean.wav'),
  planet: require('../../assets/sounds/planet.wav'),
  bump: require('../../assets/sounds/bump.wav'),
  pop: require('../../assets/sounds/pop.wav'),
  power: require('../../assets/sounds/power.wav'),
  dry: require('../../assets/sounds/dry.wav'),
  rest: require('../../assets/sounds/rest.wav'),
  count: require('../../assets/sounds/count.wav'),
  close: require('../../assets/sounds/close.wav'),
};
export type SoundName = keyof typeof FILES;
const VOLUME: Record<SoundName, number> = {
  tap: 0.4, up: 0.3, down: 0.3, dew: 0.4, water: 0.5, bloom: 0.5, clean: 0.55, planet: 0.6, bump: 0.65, pop: 0.6, power: 0.5, dry: 0.5, rest: 0.55, count: 0.45, close: 0.45,
};

let players: Partial<Record<SoundName, AudioPlayer>> = {};
let music: AudioPlayer | null = null;

/** Audio is decoration: if the device cannot play it, the game carries on silently. */
const quietly = (fn: () => void) => { try { fn(); } catch { /* no audio on this device */ } };

export function loadSounds() {
  quietly(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers', shouldPlayInBackground: false }).catch(() => {});
    for (const name of Object.keys(FILES) as SoundName[]) {
      const p = createAudioPlayer(FILES[name]);
      p.volume = VOLUME[name];
      players[name] = p;
    }
    music = createAudioPlayer(require('../../assets/sounds/music.wav'));
    music.loop = true;
    music.volume = 0.3;
  });
}
export function unloadSounds() {
  quietly(() => { Object.values(players).forEach((p) => p?.remove()); music?.remove(); });
  players = {};
  music = null;
}
export function playSound(name: SoundName) {
  quietly(() => {
    const p = players[name];
    if (!p) return;
    p.seekTo(0).catch(() => {});
    p.play();
  });
}
export function setMusic(on: boolean) { quietly(() => (on ? music?.play() : music?.pause())); }

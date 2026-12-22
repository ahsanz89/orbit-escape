import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/** Add this game's own effects. 'tap' is used by the buttons in kit.tsx. */
const FILES = {
  tap: require('../../assets/sounds/tap.wav'),
};
export type SoundName = keyof typeof FILES;
const VOLUME: Record<SoundName, number> = { tap: 0.4 };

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
    music.volume = 0.28;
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

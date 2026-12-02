import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, Pressable, SafeAreaView, StatusBar, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import * as Haptics from 'expo-haptics';
import { create, dailySeed, laneFromX, pause, resume, setLane, step, pos, State } from './src/engine/game';
import { O } from './src/engine/config';
import { applyRun, buySkin, MISSIONS, SKINS } from './src/engine/meta';
import { asyncKV, DEFAULT_PROGRESS, DEFAULT_SETTINGS, load, Progress, save, Settings } from './src/storage/storage';

type Screen = 'home' | 'tutorial' | 'game' | 'settings' | 'shop';
const C = { bg: '#0B1030', panel: '#22315A', text: '#F2F6FF', muted: '#A9B6D8', accent: '#5CE1E6' };
const GLYPH = { star: { g: '★', bg: '#FFD166' }, rock: { g: '', bg: '#7A6F66' }, shield: { g: '⛨', bg: '#7CE38B' }, magnet: { g: 'U', bg: '#FF8A5B' } } as const;

function Btn({ label, onPress, ghost }: { label: string; onPress: () => void; ghost?: boolean }) {
  return (<Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.btn, ghost && s.ghost, pressed && { opacity: 0.7 }]}><Text style={[s.btnText, ghost && { color: C.text }]}>{label}</Text></Pressable>);
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [daily, setDaily] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [progress, setProgress] = useState<Progress>(DEFAULT_PROGRESS);
  const [ready, setReady] = useState(false);
  useEffect(() => { (async () => { setSettings(await load(asyncKV, 'oe.settings', DEFAULT_SETTINGS)); setProgress(await load(asyncKV, 'oe.progress', DEFAULT_PROGRESS)); setReady(true); })(); }, []);
  const updP = useCallback((p: Progress) => { setProgress(p); save(asyncKV, 'oe.progress', p); }, []);
  const updS = (v: Settings) => { setSettings(v); save(asyncKV, 'oe.settings', v); };
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { if (screen === 'home' || screen === 'game') return screen === 'game'; setScreen('home'); return true; }); return () => sub.remove(); }, [screen]);
  const play = (d: boolean) => { setDaily(d); setScreen(progress.tutorialDone ? 'game' : 'tutorial'); };
  const db = (progress as any).dailyBest?.[dailySeed(new Date())];
  if (!ready) return <View style={s.root} />;
  return (
    <SafeAreaView style={s.root}>
      <StatusBar barStyle="light-content" />
      {screen === 'home' && (<View style={s.center}>
        <Text style={s.title}>ORBIT ESCAPE</Text><Text style={s.muted}>Tap a zone to change orbit lane.</Text>
        <Text style={s.best}>Best {progress.best}  ·  Coins {progress.coins}</Text>
        <Btn label="Play" onPress={() => play(false)} /><Btn ghost label={`Daily challenge${db != null ? ` (${db})` : ''}`} onPress={() => play(true)} />
        <Btn ghost label="Ships" onPress={() => setScreen('shop')} /><Btn ghost label="Settings" onPress={() => setScreen('settings')} />
        {MISSIONS.map((m) => <Text key={m.id} style={s.muted}>{(progress.missions[m.id] ?? 0) >= m.target ? '✓ ' : '○ '}{m.label}</Text>)}
      </View>)}
      {screen === 'tutorial' && (<View style={s.center}>
        <Text style={s.title}>How to play</Text>
        <Text style={s.body}>Your ship circles the planet automatically. Tap the left, middle or right third of the screen (or drag) to jump to the inner, middle or outer orbit.</Text>
        <Text style={s.body}>★ stars score points. Each group of asteroids always leaves one open lane.</Text>
        <Text style={s.body}>⛨ shields absorb one asteroid. U magnets pull in nearby stars.</Text>
        <Btn label="Got it, play!" onPress={() => { updP({ ...progress, tutorialDone: true }); setScreen('game'); }} />
      </View>)}
      {screen === 'settings' && (<View style={s.center}><Text style={s.title}>Settings</Text>
        {(['sound', 'music', 'haptics', 'reduceEffects'] as const).map((k) => <Btn key={k} ghost label={`${{ sound: 'Sound', music: 'Music', haptics: 'Haptics', reduceEffects: 'Reduce effects' }[k]}: ${settings[k] ? 'On' : 'Off'}`} onPress={() => updS({ ...settings, [k]: !settings[k] })} />)}
        <Btn label="Back" onPress={() => setScreen('home')} /></View>)}
      {screen === 'shop' && (<View style={s.center}><Text style={s.title}>Ships</Text><Text style={s.best}>Coins {progress.coins}</Text>
        {SKINS.map((k, i) => <Btn key={k.name} ghost={progress.skin !== i} label={`${k.name} ${progress.unlocked.includes(i) ? (progress.skin === i ? '(equipped)' : '(owned)') : `- ${k.cost} coins`}`} onPress={() => { const p = buySkin(progress, i); if (p) updP(p); }} />)}
        <Btn label="Back" onPress={() => setScreen('home')} /></View>)}
      {screen === 'game' && <Game daily={daily} settings={settings} progress={progress} onFinish={updP} onHome={() => setScreen('home')} />}
    </SafeAreaView>
  );
}

function Game({ daily, settings, progress, onFinish, onHome }: { daily: boolean; settings: Settings; progress: Progress; onFinish: (p: Progress) => void; onHome: () => void }) {
  const { width, height } = useWindowDimensions(); const k = width / O.width; const cyPx = height / 2;
  const seed = () => (daily ? dailySeed(new Date()) : (Date.now() & 0xffffff));
  const ref = useRef<State>(create(seed())); const reported = useRef(false); const progRef = useRef(progress); progRef.current = progress;
  const [, tick] = useState(0);
  const hap = useCallback((st: Haptics.ImpactFeedbackStyle) => { if (settings.haptics) Haptics.impactAsync(st).catch(() => {}); }, [settings.haptics]);
  useEffect(() => {
    let raf = 0; let last = Date.now();
    const loop = () => {
      const now = Date.now(); const dt = (now - last) / 1000; last = now; const g = ref.current;
      for (const ev of step(g, dt)) {
        if (ev.star || ev.power) hap(Haptics.ImpactFeedbackStyle.Light); if (ev.shielded || ev.died) hap(Haptics.ImpactFeedbackStyle.Heavy);
        if (ev.died && !reported.current) { reported.current = true; onFinish(applyRun(progRef.current, { score: g.score, stars: g.stars, dodged: g.dodged, daily, dailyKey: dailySeed(new Date()) })); }
      }
      tick((t) => (t + 1) % 1e6); raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const a = AppState.addEventListener('change', (st) => { if (st !== 'active') pause(ref.current); });
    const b = BackHandler.addEventListener('hardwareBackPress', () => { const g = ref.current; if (g.phase === 'playing') pause(g); else if (g.phase === 'paused') resume(g); else onHome(); return true; });
    return () => { cancelAnimationFrame(raf); a.remove(); b.remove(); };
  }, [hap, onFinish, onHome, daily]);
  const g = ref.current; const col = SKINS[progress.skin]?.color ?? C.accent;
  const restart = () => { ref.current = create(seed()); reported.current = false; };
  const touch = (e: any) => setLane(g, laneFromX(e.nativeEvent.pageX, width));
  const dot = (x: number, y: number, r: number, style: any, key?: any) => <View key={key} style={[{ position: 'absolute', left: x * k - r * k, top: cyPx + y * k - r * k, width: r * 2 * k, height: r * 2 * k, borderRadius: 99 }, style]} />;
  const me = pos(g.theta, g.r);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg, overflow: 'hidden' }} onStartShouldSetResponder={() => true} onResponderGrant={touch} onResponderMove={touch} accessibilityLabel="Tap left, middle or right to choose orbit lane">
      {[0, 1, 2].map((i) => dot(O.cx, 0, O.laneR[i], { borderWidth: 2, borderColor: g.lane === i ? '#ffffff55' : '#ffffff1a' }, 'l' + i))}
      {dot(O.cx, 0, 46, { backgroundColor: '#3C6FD1', borderWidth: 4, borderColor: '#6C9BFF' })}
      {g.items.map((it) => { if (it.done) return null; const p = pos(it.theta, it.r); const gl = GLYPH[it.kind];
        return <View key={it.id} style={{ position: 'absolute', left: p.x * k - 14 * k, top: cyPx + p.y * k - 14 * k, width: 28 * k, height: 28 * k, borderRadius: 99, backgroundColor: gl.bg, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: 'rgba(0,0,0,0.5)', fontSize: 15 * k, fontWeight: '900' }}>{gl.g}</Text></View>; })}
      {dot(me.x, me.y, O.craftR + 2, { backgroundColor: col, borderWidth: g.shield > 0 ? 3 : 0, borderColor: '#7CE38B' })}
      <View style={s.hud} pointerEvents="none">
        <Text style={s.score}>{g.score}</Text><Text style={s.muted}>★ {g.stars}{g.shield > 0 ? '  ⛨' : ''}{g.magnet > 0 ? '  U' : ''}{daily ? '  · Daily' : ''}</Text>
        {g.phase === 'ready' && <Text style={s.hint}>Tap left / middle / right to pick a lane</Text>}
      </View>
      {g.phase === 'playing' && <Pressable style={s.pause} accessibilityLabel="Pause" onPress={() => pause(g)}><Text style={s.btnText}>II</Text></Pressable>}
      {g.phase === 'paused' && <View style={s.overlay}><Text style={s.title}>Paused</Text><Btn label="Resume" onPress={() => resume(g)} /><Btn ghost label="Restart" onPress={restart} /><Btn ghost label="Home" onPress={onHome} /></View>}
      {g.phase === 'over' && <View style={s.overlay}><Text style={s.title}>Hit!</Text><Text style={s.score}>{g.score}</Text>
        <Text style={s.best}>{daily ? 'Daily result' : g.score >= progress.best && g.score > 0 ? 'New best!' : `Best ${progress.best}`} · {g.stars} stars</Text>
        <Btn label="Retry" onPress={restart} /><Btn ghost label="Home" onPress={onHome} /></View>}
    </View>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.bg }, center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { color: C.text, fontSize: 34, fontWeight: '900', letterSpacing: 1.5 }, best: { color: '#FFD166', fontSize: 16, fontWeight: '700' }, muted: { color: C.muted, fontSize: 14 },
  body: { color: C.text, fontSize: 16, textAlign: 'center', maxWidth: 320 },
  btn: { backgroundColor: C.accent, minWidth: 240, minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 }, ghost: { backgroundColor: C.panel },
  btnText: { color: '#002A2C', fontSize: 18, fontWeight: '800' }, hud: { position: 'absolute', top: 24, left: 0, right: 0, alignItems: 'center' },
  score: { color: C.text, fontSize: 56, fontWeight: '900' }, hint: { color: C.muted, fontSize: 16, marginTop: 8 },
  pause: { position: 'absolute', top: 16, right: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#0B1030ee', alignItems: 'center', justifyContent: 'center', gap: 12 },
});

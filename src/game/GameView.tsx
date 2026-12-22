import React, { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolateColor, useAnimatedStyle, useFrameCallback, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { DEW_VIEWS, ROCK_VIEWS, WORLD, bedAngle } from '../engine/config';
import { advance, createGame, multiplier, pause, resume, revive, rockAngle, rockRadius, tap, type GameEvent, type GameState, type Mode, type Phase } from '../engine/game';
import type { TripResult } from '../engine/meta';
import { PLANETS, type Planet } from '../engine/planets';
import { Atmosphere, BreezeArt, BreezeRing, BubbleArt, DewArt, Face, PlanetLayer, PlantArt, RockArt, Sky, Spout, Springs } from '../ui/Art';
import { C } from '../ui/theme';

export interface Hud {
  phase: Phase; planet: number; layout: number; origin: number; growth: number[]; lap: number; cleanLaps: number;
  /** Stars still within reach on this planet. */
  hope: number;
  water: number; leaves: number; mult: number; bubble: boolean; breeze: boolean; revives: number; lesson: number; lessonCount: number; travelling: boolean;
  planetStars: number[]; run: TripResult;
}
export interface GameHandle { pause(): void; resume(): void; revive(): void; restart(): void }

function toHud(s: GameState): Hud {
  'worklet';
  return {
    phase: s.phase, planet: s.planet, layout: s.layout, origin: s.origin, growth: s.growth.slice(), lap: s.lap, cleanLaps: s.cleanLaps,
    hope: s.lapClean && s.cleanLaps === s.lap && s.lap < WORLD.growth ? 3 : s.lap < WORLD.growth + 2 ? 2 : 1,
    water: s.water, leaves: s.leaves, mult: multiplier(s), bubble: s.bubble > 0, breeze: s.breeze > 0, revives: s.revivesUsed,
    lesson: s.lesson, lessonCount: s.lessonCount, travelling: s.travel > 0,
    planetStars: s.planetStars.slice(),
    run: {
      score: s.score, dew: s.dewCount, watered: s.watered, blooms: s.blooms, planets: s.planetStars.length, perfects: s.perfects,
      closeCalls: s.closeCalls, bestChain: s.bestChain, cleanLaps: s.cleanTotal,
    },
  };
}
export const FIRST_HUD: Hud = toHud(createGame({ seed: 1 }));
const newSeed = () => Math.floor(Math.random() * 0x7fffffff);
const SPARKS = 10;

/** Space kept for the score above the world and the planet's name below it. */
export const TOP = 122;
export const BOTTOM = 74;
export function useWorld() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const top = insets.top + TOP;
  const bottom = insets.bottom + BOTTOM;
  const scale = Math.min(width / 366, (height - top - bottom) / 362, 2.1);
  return { width, height, scale, cx: width / 2, cy: top + (height - top - bottom) / 2, insets };
}

/**
 * Draws and runs the game. The rules and every moving part run on the UI thread, so play stays
 * smooth while React is busy; React hears about it only when something happens (onEvents).
 */
export const GameView = forwardRef<GameHandle, {
  mode: Mode; easy?: boolean; skin: number; calm: boolean; route: number[]; onEvents: (events: GameEvent[], hud: Hud) => void;
}>(function GameView({ mode, easy = false, skin, calm, route, onEvents }, ref) {
  const { width, height, scale, cx, cy } = useWorld();
  const initial = useMemo(() => createGame({ seed: newSeed(), mode, easy }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [hud, setHud] = useState<Hud>(() => toHud(initial));
  const game = useSharedValue<GameState>(initial);
  const frame = useSharedValue(0);
  const tilt = useSharedValue(0);
  const squash = useSharedValue(0);
  const shake = useSharedValue(0);
  const pulse = useSharedValue(0);
  const spark = useSharedValue({ x: 0, y: 0, kind: 0 });
  const sparkT = useSharedValue(1);
  const rain = useSharedValue(0);
  const rainT = useSharedValue(1);
  const planet = PLANETS[route[hud.planet % route.length]];

  const report = useCallback((events: GameEvent[], h: Hud) => { setHud(h); onEvents(events, h); }, [onEvents]);

  useFrameCallback(({ timeSincePreviousFrame }) => {
    'worklet';
    const s = game.value;
    if (s.phase !== 'playing') return;
    const events = advance(s, (timeSincePreviousFrame ?? 16) / 1000);
    frame.value += 1;
    if (events.length === 0) return;
    for (const e of events) {
      if (e === 'water') {
        rain.value = s.origin + bedAngle(s.layout, s.nextBed % s.growth.length);
        rainT.value = 0;
        rainT.value = withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) });
        squash.value = withSequence(withTiming(1, { duration: 70 }), withSpring(0, { damping: 20, stiffness: 260 }));
      }
      if (e === 'cleanLap' || e === 'planet') pulse.value = calm ? 0 : withSequence(withTiming(1, { duration: 140 }), withTiming(0, { duration: 460 }));
      if (calm) continue;
      if (e === 'dew' || e === 'bump' || e === 'popped' || e === 'bubble' || e === 'breeze' || e === 'bloom') {
        const r = e === 'bloom' ? WORLD.planetR + 18 : s.r;
        const a = e === 'bloom' ? s.origin + bedAngle(s.layout, s.nextBed % s.growth.length) : s.theta;
        spark.value = { x: Math.cos(a) * r, y: Math.sin(a) * r, kind: e === 'bump' || e === 'popped' ? 2 : e === 'bloom' ? 1 : 0 };
        sparkT.value = 0;
        sparkT.value = withTiming(1, { duration: e === 'dew' ? 380 : 700, easing: Easing.out(Easing.cubic) });
      }
      if (e === 'bump') shake.value = withSequence(withTiming(1, { duration: 40 }), withTiming(-0.8, { duration: 60 }), withTiming(0.5, { duration: 60 }), withTiming(0, { duration: 80 }));
    }
    // Passing a rock changes nothing React shows.
    if (events.length > 1 || events[0] !== 'dodged') scheduleOnRN(report, events, toHud(s));
  });

  useImperativeHandle(ref, () => ({
    pause: () => scheduleOnUI(() => {
      'worklet';
      if (game.value.phase !== 'playing') return;
      pause(game.value);
      scheduleOnRN(report, [], toHud(game.value));
    }),
    resume: () => scheduleOnUI(() => { 'worklet'; resume(game.value); scheduleOnRN(report, [], toHud(game.value)); }),
    revive: () => scheduleOnUI(() => { 'worklet'; revive(game.value); frame.value += 1; scheduleOnRN(report, [], toHud(game.value)); }),
    restart: () => {
      const seed = newSeed();
      scheduleOnUI(() => {
        'worklet';
        game.value = createGame({ seed, mode, easy });
        frame.value += 1;
        scheduleOnRN(report, [], toHud(game.value));
      });
    },
  }), [game, frame, mode, easy, report]);

  const down = useCallback(() => scheduleOnUI(() => {
    'worklet';
    const events = tap(game.value);
    if (events.length === 0) return;
    if (events[0] !== 'start') tilt.value = withSequence(withTiming(events[0] === 'up' ? -1 : 1, { duration: 70 }), withSpring(0, { damping: 18, stiffness: 160 }));
    scheduleOnRN(report, events, toHud(game.value));
  }), [game, report, tilt]);

  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value * 8 }, { translateY: shake.value * -5 }] }));
  /** Finished planets swell, then shrink away; the next one grows out of the distance. */
  const world = useAnimatedStyle(() => {
    void frame.value;
    const t = game.value.travel;
    const half = WORLD.travelTime / 2;
    let k = 1;
    if (t > half) {
      const p = 1 - (t - half) / half;
      k = p < 0.55 ? 1 + 0.06 * Math.sin((p / 0.55) * Math.PI) : Math.max(0.02, 1 - ((p - 0.55) / 0.45) ** 2);
    } else if (t > 0) {
      const p = 1 - t / half;
      k = Math.max(0.02, 1 - (1 - p) ** 3);
    }
    return { opacity: k < 0.05 ? 0 : 1, transform: [{ translateX: cx }, { translateY: cy }, { scale: k + pulse.value * 0.045 }] };
  });

  const growth = hud.growth.reduce((a, b) => a + b, 0) / (hud.growth.length * WORLD.growth);
  const size = WORLD.planetR * scale * (200 / 78); // PlanetLayer draws a 78-unit planet in a 200-unit box
  return (
    <View style={StyleSheet.absoluteFill} accessible accessibilityRole="button" accessibilityLabel="Game. Tap to change orbit: low to water, high to collect dew."
      onStartShouldSetResponder={() => true} onResponderGrant={down}>
      <Animated.View style={[StyleSheet.absoluteFill, shakeStyle]} pointerEvents="none">
        <View style={StyleSheet.absoluteFill}><Sky width={width} height={height} /></View>
        <Orbits cx={cx} cy={cy} scale={scale} />
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }, world]}>
          <Middle size={size * 1.3}><Atmosphere color={planet.leaf} size={size * 1.3} /></Middle>
          <Middle size={size}><PlanetLayer p={planet} kind="bare" size={size} /></Middle>
          <Fade key={`moss${hud.planet}`} on={Math.min(1, growth * 3)} size={size} calm={calm}><PlanetLayer p={planet} kind="moss" size={size} /></Fade>
          <Fade key={`lush${hud.planet}`} on={growth < 0.6 ? 0 : (growth - 0.4) / 0.6} size={size} calm={calm}><PlanetLayer p={planet} kind="lush" size={size} /></Fade>
          {[0, 1, 2].map((i) => <Fade key={`${hud.planet}w${i}`} on={hud.cleanLaps > i ? 1 : 0} size={size} calm={calm}><PlanetLayer p={planet} kind="wild" layer={i} size={size} /></Fade>)}
          {hud.growth.map((stage, i) => <Bed key={`${hud.planet}b${i}`} p={planet} stage={stage} angle={hud.origin + bedAngle(hud.layout, i)} scale={scale} calm={calm} />)}
          <View style={{ position: 'absolute', left: -50 * scale, top: -46 * scale, width: 100 * scale, alignItems: 'center' }}>
            <Face mood={growth >= 1 ? 2 : growth > 0.3 ? 1 : 0} size={82 * scale} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: 62 * scale, marginTop: 1 * scale }}>
              {Array.from({ length: WORLD.waterMax }, (_, i) => <View key={i} style={{ padding: scale }}><DewArt size={18 * scale} empty={i >= hud.water} /></View>)}
            </View>
          </View>
        </Animated.View>
        {Array.from({ length: DEW_VIEWS }, (_, i) => <DewView key={i} slot={i} game={game} frame={frame} scale={scale} cx={cx} cy={cy} />)}
        <PowerView kind="bubble" game={game} frame={frame} scale={scale} cx={cx} cy={cy} />
        <PowerView kind="breeze" game={game} frame={frame} scale={scale} cx={cx} cy={cy} />
        {Array.from({ length: ROCK_VIEWS }, (_, i) => <RockView key={i} slot={i} game={game} frame={frame} scale={scale} cx={cx} cy={cy} />)}
        {[0, 1, 2, 3].map((i) => <Raindrop key={i} index={i} angle={rain} t={rainT} scale={scale} cx={cx} cy={cy} />)}
        <Craft game={game} frame={frame} tilt={tilt} squash={squash} skin={skin} thirsty={hud.water === 0} scale={scale} cx={cx} cy={cy} />
        {!calm && Array.from({ length: SPARKS }, (_, i) => <Spark key={i} index={i} at={spark} t={sparkT} scale={scale} cx={cx} cy={cy} />)}
      </Animated.View>
    </View>
  );
});

const Middle = ({ size, children }: { size: number; children: React.ReactNode }) => <View style={{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size }}>{children}</View>;

/** Cross-fades a layer of the planet as it greens. */
function Fade({ on, size, calm, children }: { on: number; size: number; calm: boolean; children: React.ReactNode }) {
  const v = useSharedValue(on);
  useEffect(() => { v.value = withTiming(on, { duration: calm ? 0 : 500 }); }, [on, calm, v]);
  const style = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[{ position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size }, style]}>{children}</Animated.View>;
}

/** The low orbit is a dotted trail of drops, the high one a thin solid line. */
const Orbits = memo(function Orbits({ cx, cy, scale }: { cx: number; cy: number; scale: number }) {
  const ring = (r: number, dashed: boolean) => (
    <View style={{ position: 'absolute', left: cx - r * scale, top: cy - r * scale, width: r * 2 * scale, height: r * 2 * scale, borderRadius: r * scale, borderWidth: dashed ? 2 : 1.5, borderStyle: dashed ? 'dashed' : 'solid', borderColor: dashed ? C.dew : C.ink, opacity: dashed ? 0.4 : 0.22 }} />
  );
  return <>{ring(WORLD.lowR, true)}{ring(WORLD.highR, false)}</>;
});

/** One bed: the plant, and three pips inside the planet's rim that fill with each watering. */
const Bed = memo(function Bed({ p, stage, angle, scale, calm }: { p: Planet; stage: number; angle: number; scale: number; calm: boolean }) {
  const pop = useSharedValue(1);
  useEffect(() => {
    if (stage === 0 || calm) return;
    pop.value = 0.55;
    pop.value = withSpring(1, { damping: 11, stiffness: 190 });
  }, [stage, calm, pop]);
  const style = useAnimatedStyle(() => ({ transform: [{ scaleX: 1.3 - pop.value * 0.3 }, { scaleY: pop.value }] }));
  const w = 38 * scale;
  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, transform: [{ rotate: `${angle + Math.PI / 2}rad` }] }}>
      <Animated.View style={[{ position: 'absolute', left: -w / 2, top: -WORLD.planetR * scale - w * 0.93, width: w, height: w, transformOrigin: 'bottom' }, style]}><PlantArt p={p} stage={stage} size={w} /></Animated.View>
      {stage < WORLD.growth ? (
        <View style={{ position: 'absolute', left: -20 * scale, width: 40 * scale, top: -(WORLD.planetR - 7) * scale, flexDirection: 'row', justifyContent: 'center', gap: 2.5 * scale }}>
          {[0, 1, 2].map((i) => <View key={i} style={{ width: 6.5 * scale, height: 6.5 * scale, borderRadius: 4 * scale, borderWidth: 1.4 * scale, borderColor: i < stage ? '#FFFFFF' : C.dark, backgroundColor: i < stage ? C.dew : '#1B0E3B66' }} />)}
        </View>
      ) : null}
    </View>
  );
});

interface Moving { game: SharedValue<GameState>; frame: SharedValue<number>; scale: number; cx: number; cy: number }

/** Fades things in as they come into view ahead, and out just behind the craft. */
function visibility(ahead: number, s: GameState): number {
  'worklet';
  const near = Math.max(0, Math.min(1, (WORLD.aheadSeen + 0.25 - ahead) / 0.25)) * Math.max(0, Math.min(1, 1 + (ahead + 0.12) / 0.4));
  return s.travel > 0 ? near * (1 - s.travel / (WORLD.travelTime / 2)) : near;
}

const RockView = memo(function RockView({ slot, game, frame, scale, cx, cy }: Moving & { slot: number }) {
  const size = 46 * scale;
  const style = useAnimatedStyle(() => {
    void frame.value;
    const s = game.value;
    const k = s.rocks.find((q) => q.slot === slot);
    if (!k || k.broken) return { opacity: 0, transform: [{ translateX: -999 }, { translateY: 0 }, { rotate: '0rad' }, { scale: 1 }] };
    const a = rockAngle(k, s.theta);
    const r = rockRadius(k, s.theta, s.omega);
    return {
      opacity: visibility(a - s.theta, s),
      transform: [{ translateX: cx + Math.cos(a) * r * scale - size / 2 }, { translateY: cy + Math.sin(a) * r * scale - size / 2 }, { rotate: `${a + Math.PI / 2 + Math.sin(s.time * 1.6 + slot) * 0.12}rad` }, { scale: 1 }],
    };
  });
  const springs = useAnimatedStyle(() => {
    void frame.value;
    const k = game.value.rocks.find((q) => q.slot === slot);
    return { opacity: k?.hops ? 1 : 0, transform: [{ scaleY: 1 + Math.sin(game.value.time * 9) * 0.15 }] };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, springs]}><Springs size={size} /></Animated.View>
      <RockArt kind={slot} size={size} />
    </Animated.View>
  );
});

const DewView = memo(function DewView({ slot, game, frame, scale, cx, cy }: Moving & { slot: number }) {
  const size = 26 * scale;
  const style = useAnimatedStyle(() => {
    void frame.value;
    const s = game.value;
    const d = s.dews.find((q) => q.slot === slot);
    if (!d || d.taken || d.kind !== 'dew') return { opacity: 0, transform: [{ translateX: -999 }, { translateY: 0 }, { rotate: '0rad' }] };
    const r = WORLD.highR + Math.sin(s.time * 3 + slot) * 1.6;
    return {
      opacity: visibility(d.at - s.theta, s),
      transform: [{ translateX: cx + Math.cos(d.at) * r * scale - size / 2 }, { translateY: cy + Math.sin(d.at) * r * scale - size / 2 }, { rotate: `${d.at + Math.PI / 2}rad` }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}><DewArt size={size} /></Animated.View>;
});

const PowerView = memo(function PowerView({ kind, game, frame, scale, cx, cy }: Moving & { kind: 'bubble' | 'breeze' }) {
  const size = 36 * scale;
  const style = useAnimatedStyle(() => {
    void frame.value;
    const s = game.value;
    const d = s.dews.find((q) => q.kind === kind && !q.taken);
    if (!d) return { opacity: 0, transform: [{ translateX: -999 }, { translateY: 0 }, { scale: 1 }] };
    return {
      opacity: visibility(d.at - s.theta, s),
      transform: [{ translateX: cx + Math.cos(d.at) * WORLD.highR * scale - size / 2 }, { translateY: cy + Math.sin(d.at) * WORLD.highR * scale - size / 2 }, { scale: 1 + Math.sin(s.time * 5) * 0.08 }],
    };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>{kind === 'bubble' ? <BubbleArt size={size} /> : <BreezeArt size={size} />}</Animated.View>;
});

/** Drops that fall from the can onto the bed. */
function Raindrop({ index, angle, t, scale, cx, cy }: { index: number; angle: SharedValue<number>; t: SharedValue<number>; scale: number; cx: number; cy: number }) {
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, t.value * 1.3 - index * 0.1));
    const a = angle.value + (index - 1.5) * 0.045;
    const r = WORLD.lowR - 12 - p * 22;
    return { opacity: p <= 0 || p >= 1 ? 0 : 1, transform: [{ translateX: cx + Math.cos(a) * r * scale - 2.5 * scale }, { translateY: cy + Math.sin(a) * r * scale - 4 * scale }, { rotate: `${a + Math.PI / 2}rad` }] };
  });
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: 5 * scale, height: 8 * scale, borderRadius: 3 * scale, backgroundColor: C.dew, borderWidth: 1, borderColor: '#FFFFFF' }, style]} />;
}

function Craft({ game, frame, tilt, squash, skin, thirsty, scale, cx, cy }: Moving & { tilt: SharedValue<number>; squash: SharedValue<number>; skin: number; thirsty: boolean }) {
  const size = 50 * scale;
  const ring = 66 * scale;
  const style = useAnimatedStyle(() => {
    void frame.value;
    const s = game.value;
    const r = s.r + Math.sin(s.time * 6) * 1.2;
    return {
      opacity: s.safe > 0 && Math.floor(s.safe * 10) % 2 === 1 ? 0.45 : 1,
      transform: [
        { translateX: cx + Math.cos(s.theta) * r * scale - size / 2 }, { translateY: cy + Math.sin(s.theta) * r * scale - size / 2 },
        { rotate: `${s.theta + Math.PI / 2 + tilt.value * 0.42}rad` }, { scaleX: 1 + squash.value * 0.12 }, { scaleY: 1 - squash.value * 0.14 },
      ],
    };
  });
  const place = { position: 'absolute' as const, left: (size - ring) / 2, top: (size - ring) / 2, width: ring, height: ring };
  // Both power-ups blink for their last two seconds.
  const bubble = useAnimatedStyle(() => { void frame.value; const b = game.value.bubble; return { opacity: b <= 0 || (b < 2 && Math.floor(b * 6) % 2 === 0) ? 0 : 1 }; });
  const breeze = useAnimatedStyle(() => { void frame.value; const b = game.value.breeze; return { opacity: b <= 0 || (b < 2 && Math.floor(b * 6) % 2 === 0) ? 0 : 1, transform: [{ rotate: `${game.value.time * 5}rad` }] }; });
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, style]}>
      <Animated.View style={[place, breeze]}><BreezeRing size={ring} /></Animated.View>
      <Spout size={size} skin={skin} thirsty={thirsty} />
      <Animated.View style={[place, bubble]}><BubbleArt size={ring} /></Animated.View>
    </Animated.View>
  );
}

const SPARK_COLORS = [C.dew, C.petal, C.ember];
function Spark({ index, at, t, scale, cx, cy }: { index: number; at: SharedValue<{ x: number; y: number; kind: number }>; t: SharedValue<number>; scale: number; cx: number; cy: number }) {
  const angle = (index / SPARKS) * Math.PI * 2 + 0.3;
  const size = (index % 3 === 0 ? 8 : 5.5) * scale;
  const style = useAnimatedStyle(() => {
    const reach = 10 + (at.value.kind === 0 ? 22 : 40) * t.value * (index % 2 ? 1 : 0.7);
    return {
      opacity: t.value >= 1 ? 0 : 1 - t.value,
      backgroundColor: interpolateColor(at.value.kind, [0, 1, 2], SPARK_COLORS),
      transform: [{ translateX: cx + (at.value.x + Math.cos(angle) * reach) * scale - size / 2 }, { translateY: cy + (at.value.y + Math.sin(angle) * reach) * scale - size / 2 }, { rotate: `${angle}rad` }],
    };
  });
  // Petal-shaped, not round.
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size * 1.4, height: size, borderTopLeftRadius: size, borderBottomRightRadius: size }, style]} />;
}

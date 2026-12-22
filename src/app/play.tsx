import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeOut, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WORLD } from '../engine/config';
import type { GameEvent } from '../engine/game';
import { activeMissions, addPlanet, grownCount, planRoute, settleTrip, type Grown, type Mission, type TripResult } from '../engine/meta';
import { PLANETS } from '../engine/planets';
import { FIRST_HUD, GameView, useWorld, type GameHandle, type Hud } from '../game/GameView';
import { useApp } from '../state/AppState';
import { DewArt, LeafArt, PlanetPortrait, StarArt, Stars } from '../ui/Art';
import { Bar, Button, IconButton } from '../ui/kit';
import { Overlay, Row } from '../ui/Overlay';
import { C, F, SHAPE, text } from '../ui/theme';

interface Outcome { run: TripResult; finished: boolean; newBest: boolean; completed: Mission[]; best: number; grown: Grown[]; first: number }

export default function Play() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { settings, progress, getProgress, setProgress, calm, play, buzz, setHush } = useApp();
  const world = useWorld();
  const game = useRef<GameHandle>(null);
  const [route, setRoute] = useState(() => planRoute(getProgress(), from === undefined ? undefined : Number(from)));
  const [hud, setHud] = useState<Hud>(FIRST_HUD);
  const [note, setNote] = useState<{ id: number; text: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [count, setCount] = useState(0);
  const last = useRef<Hud>(FIRST_HUD);
  /** What this trip has already paid out, in case it is continued. */
  const banked = useRef<TripResult | null>(null);
  const completed = useRef<Mission[]>([]);
  const grown = useRef<Grown[]>([]);
  /** Planets grown for the first time on this trip. */
  const firsts = useRef(0);
  const noteId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Leaving a paused trip still banks what it earned. */
  const bank = useRef(() => {});
  useEffect(() => {
    bank.current = () => {
      setProgress(settleTrip(getProgress(), last.current.run, banked.current).progress);
      banked.current = last.current.run;
    };
  }, [getProgress, setProgress]);
  const say = useCallback((t: string) => setNote({ id: ++noteId.current, text: t }), []);
  const finish = useCallback((h: Hud, finished: boolean) => {
    const result = settleTrip(getProgress(), h.run, banked.current);
    setProgress(result.progress); // saved before the results appear, so closing the app loses nothing
    banked.current = h.run;
    completed.current = [...completed.current, ...result.completed];
    const done: Outcome = { run: h.run, finished, newBest: result.newBest, best: result.progress.best, completed: completed.current, grown: grown.current, first: firsts.current };
    play(finished ? 'planet' : 'rest');
    timer.current = setTimeout(() => {
      setOutcome(done);
      if (result.newBest && h.run.score > 0) { play('clean'); buzz('success'); }
    }, 900);
  }, [getProgress, setProgress, play, buzz]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const onEvents = useCallback((events: GameEvent[], h: Hud) => {
    last.current = h;
    setHud(h);
    setHush(h.phase === 'paused');
    for (const e of events) {
      if (e === 'up' || e === 'down' || e === 'dew' || e === 'water') play(e);
      if (e === 'dew' || e === 'water') buzz('light');
      else if (e === 'bloom') play('bloom');
      else if (e === 'dry') { play('dry'); say('Can is empty. Fly high for dew!'); }
      else if (e === 'closeCall') { play('close'); say('Close call!'); }
      else if (e === 'bubble') { play('power'); say('Bubble! It takes one bump'); }
      else if (e === 'breeze') { play('power'); say('Breeze! Dew comes to you'); }
      else if (e === 'popped') { play('pop'); buzz('light'); say('Pop! Bubble saved you'); }
      else if (e === 'bump') { play('bump'); buzz('heavy'); if (h.phase === 'playing') say('Oops! Some water spilled'); }
      else if (e === 'cleanLap') { play('clean'); say('Clean lap!'); }
      else if (e === 'planet') {
        const stars = h.planetStars[h.planetStars.length - 1];
        const planet = route[h.planet % route.length];
        if (!getProgress().galaxy[PLANETS[planet].id]) firsts.current += 1;
        setProgress(addPlanet(getProgress(), { planet, stars }));
        grown.current = [...grown.current, { planet, stars }];
        play('planet'); buzz('success');
        setNote(null);
      } else if (e === 'rest') finish(h, false);
      else if (e === 'done') finish(h, true);
    }
  }, [play, buzz, say, finish, route, getProgress, setProgress, setHush]);
  useEffect(() => () => setHush(false), [setHush]);

  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 1300);
    return () => clearTimeout(t);
  }, [note]);
  // "3, 2, 1" before play continues, so nobody resumes straight into a rock.
  useEffect(() => {
    if (count === 0) return;
    play('count');
    const t = setTimeout(() => {
      if (count === 1) game.current?.resume();
      setCount(count - 1);
    }, 650);
    return () => clearTimeout(t);
  }, [count, play]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') return;
      setCount(0);
      game.current?.pause();
    });
    return () => sub.remove();
  }, []);
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (last.current.phase === 'paused') bank.current();
      if (last.current.phase !== 'playing') return false; // default: leave
      game.current?.pause();
      return true;
    });
    return () => sub.remove();
  }, []));

  const restart = () => {
    banked.current = null;
    completed.current = [];
    grown.current = [];
    firsts.current = 0;
    if (timer.current) clearTimeout(timer.current);
    setRoute(planRoute(getProgress()));
    setOutcome(null);
    setCount(0);
    setNote(null);
    game.current?.restart();
  };
  const leave = () => {
    if (last.current.phase === 'paused') bank.current();
    if (router.canGoBack()) router.back(); else router.replace('/');
  };
  const again = () => {
    bank.current();
    restart();
  };

  const planet = PLANETS[route[hud.planet % route.length]];
  const paused = hud.phase === 'paused' && count === 0 && !outcome;
  const justGrown = hud.travelling && hud.planetStars.length > hud.planet ? hud.planetStars[hud.planetStars.length - 1] : 0;
  const under = world.cy + (WORLD.highR + 26) * world.scale;
  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <GameView ref={game} mode="trip" easy={settings.easy} skin={progress.skin} calm={calm} route={route} onEvents={onEvents} />

      <View pointerEvents="box-none" style={[s.hud, { paddingTop: insets.top + 12 }]}>
        <View pointerEvents="none" style={s.chip} accessible accessibilityLabel={settings.easy ? 'Easy mode' : `${hud.leaves} of ${WORLD.leaves} leaves left`}>
          {settings.easy ? <Text allowFontScaling={false} style={s.chipText}>Easy</Text> : Array.from({ length: WORLD.leaves }, (_, i) => <LeafArt key={i} size={23} lost={i >= hud.leaves} />)}
        </View>
        {hud.phase === 'playing' ? <IconButton icon="pause" label="Pause" onPress={() => game.current?.pause()} /> : null}
      </View>
      <View pointerEvents="none" style={[s.scoreBox, { top: insets.top + 8 }]}>
        <Text allowFontScaling={false} style={s.score}>{hud.run.score.toLocaleString()}</Text>
        {hud.mult > 1 ? <Text allowFontScaling={false} style={s.mult}>×{hud.mult}</Text> : null}
      </View>
      {note && !outcome ? (
        <View pointerEvents="none" style={[s.noteBox, { top: insets.top + 78 }]}>
          <Animated.Text key={note.id} entering={ZoomIn.duration(140)} exiting={FadeOut.duration(160)} numberOfLines={1} allowFontScaling={false} accessibilityLiveRegion="polite" style={s.note}>{note.text}</Animated.Text>
        </View>
      ) : null}

      {!outcome && count === 0 && !paused ? (
        <View pointerEvents="none" style={[s.under, { top: Math.min(under, world.height - insets.bottom - 66) }]}>
          {hud.phase === 'ready' ? (
            <><Text allowFontScaling={false} style={s.big}>Tap to take off</Text><Text allowFontScaling={false} style={s.small}>Low waters the beds. High collects dew.</Text></>
          ) : justGrown ? (
            <><Text allowFontScaling={false} style={s.big}>{planet.name} is in bloom!</Text><Stars earned={justGrown} size={24} /></>
          ) : (
            <><Text allowFontScaling={false} style={s.big}>{planet.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text allowFontScaling={false} style={s.small}>Lap {hud.lap + 1}</Text><Stars earned={hud.hope} size={18} /></View></>
          )}
        </View>
      ) : null}
      {count > 0 ? <View pointerEvents="none" style={s.centre}><Animated.Text key={count} entering={ZoomIn.duration(180)} allowFontScaling={false} style={s.count}>{count}</Animated.Text></View> : null}

      {paused ? (
        <Overlay calm={calm}>
          <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>Paused</Text>
          <Text style={[text.body, { textAlign: 'center' }]}>Spout is hovering above {planet.name}.</Text>
          <Button kind="primary" big label="Resume" onPress={() => setCount(3)} />
          <Row><Button kind="soft" style={{ flex: 1 }} label="Start over" onPress={again} /><Button kind="soft" style={{ flex: 1 }} label="Home" onPress={leave} /></Row>
        </Overlay>
      ) : null}
      {outcome ? (
        <Overlay calm={calm}>
          <Results outcome={outcome} />
          <Button kind="primary" big label="Fly again" onPress={restart} />
          {!outcome.finished && hud.revives < 1 ? <Button kind="action" label="Keep going" detail="One second chance per trip" onPress={() => { setOutcome(null); game.current?.revive(); setCount(3); }} /> : null}
          <Row><Button kind="soft" style={{ flex: 1 }} label="Galaxy" onPress={() => router.replace('/galaxy')} /><Button kind="soft" style={{ flex: 1 }} label="Home" onPress={leave} /></Row>
        </Overlay>
      ) : null}
    </View>
  );
}

function Results({ outcome }: { outcome: Outcome }) {
  const { progress } = useApp();
  const { run, finished, newBest, completed, best, grown, first } = outcome;
  const reward = completed.reduce((n, m) => n + m.reward, 0);
  const next = activeMissions(progress)[0];
  const left = PLANETS.length - grownCount(progress);
  return (
    <View style={{ gap: 10 }}>
      <View style={{ alignItems: 'center' }}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.2} style={text.strong}>{finished ? 'Five planets in bloom!' : 'Time for Spout to rest'}</Text>
        <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontSize: 50, lineHeight: 58, color: C.ink }}>{run.score.toLocaleString()}</Text>
        <Text style={[text.strong, { color: newBest ? C.sun : C.inkSoft }]}>{newBest ? 'New best!' : `Best ${best.toLocaleString()}`}</Text>
      </View>
      {grown.length > 0 ? (
        <View style={{ alignItems: 'center', gap: 4 }}>
          <View style={s.garden}>
            {grown.slice(-5).map((g, i) => (
              <View key={i} style={{ alignItems: 'center' }}><PlanetPortrait p={PLANETS[g.planet]} size={54} stars={g.stars} beds={5} face={false} /><View style={{ flexDirection: 'row' }}>{Array.from({ length: g.stars }, (_, k) => <StarArt key={k} size={12} />)}</View></View>
            ))}
          </View>
          <Text style={[text.body, { fontSize: 14, lineHeight: 18, textAlign: 'center' }]}>{grown.length > 5 ? `${grown.length} planets grown. ` : ''}{first > 0 ? `${first} new in your galaxy${left > 0 ? `, ${left} still bare` : '. It is complete!'}` : 'All safe in your galaxy'}</Text>
        </View>
      ) : <Text style={[text.body, { textAlign: 'center' }]}>Water every bed three times and the planet blooms.</Text>}
      <View style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
        <Stat n={run.watered} label="beds watered" /><Stat n={run.cleanLaps} label="clean laps" /><Stat n={run.dew + reward} label="dew earned" />
      </View>
      {/* One mission by name; more become one line so the buttons stay on small screens. */}
      {(completed.length <= 1 ? completed : [{ id: 'all', label: `${completed.length} missions complete`, reward }]).map((m) => (
        <View key={m.id} style={s.done}><Text style={[text.strong, { flex: 1 }]}>{m.label}</Text><Text style={text.strong}>+{m.reward}</Text><DewArt size={18} /></View>
      ))}
      {next && completed.length === 0 ? (
        <View style={{ gap: 6 }}>
          <Text style={[text.body, { fontSize: 14, lineHeight: 18 }]}>Next: {next.label} ({(progress.missions[next.id] ?? 0).toLocaleString()} of {next.target.toLocaleString()})</Text>
          <Bar value={progress.missions[next.id] ?? 0} target={next.target} />
        </View>
      ) : null}
    </View>
  );
}
const Stat = ({ n, label }: { n: number; label: string }) => (
  <View style={{ alignItems: 'center' }} accessible accessibilityLabel={`${n} ${label}`}>
    <Text maxFontSizeMultiplier={1.2} style={{ fontFamily: F.display, fontSize: 22, color: C.ink }}>{n}</Text>
    <Text maxFontSizeMultiplier={1.2} style={[text.body, { fontSize: 13, lineHeight: 17 }]}>{label}</Text>
  </View>
);

const s = StyleSheet.create({
  hud: { position: 'absolute', left: 0, right: 0, top: 0, paddingHorizontal: 14, flexDirection: 'row', justifyContent: 'space-between' },
  chip: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 11, backgroundColor: C.paper, borderWidth: 2, borderColor: C.line, ...SHAPE.icon },
  chipText: { fontFamily: F.bold, fontSize: 16, color: C.ink },
  scoreBox: { position: 'absolute', left: 100, right: 100, alignItems: 'center' },
  score: { fontFamily: F.display, fontSize: 36, lineHeight: 44, color: C.ink },
  mult: { fontFamily: F.bold, fontSize: 15, lineHeight: 20, color: C.dark, backgroundColor: C.sun, paddingHorizontal: 12, overflow: 'hidden', ...SHAPE.chip },
  noteBox: { position: 'absolute', left: 8, right: 8, alignItems: 'center' },
  note: { fontFamily: F.display, fontSize: 17, lineHeight: 24, color: C.dark, backgroundColor: C.primary, paddingHorizontal: 16, paddingVertical: 4, overflow: 'hidden', ...SHAPE.chip },
  under: { position: 'absolute', left: 8, right: 8, alignItems: 'center', gap: 2 },
  big: { fontFamily: F.display, fontSize: 23, lineHeight: 29, color: C.ink },
  small: { fontFamily: F.body, fontSize: 15, lineHeight: 20, color: C.inkSoft, textAlign: 'center' },
  centre: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  count: { fontFamily: F.display, fontSize: 96, lineHeight: 112, color: C.ink, textShadowColor: C.night, textShadowOffset: { width: 0, height: 5 }, textShadowRadius: 1 },
  garden: { flexDirection: 'row', justifyContent: 'center' },
  done: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.paperDim, paddingHorizontal: 14, paddingVertical: 9, ...SHAPE.chip },
});

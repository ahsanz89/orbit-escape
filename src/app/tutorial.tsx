import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { GameEvent } from '../engine/game';
import { FIRST_HUD, GameView, type GameHandle, type Hud } from '../game/GameView';
import { useApp } from '../state/AppState';
import { LeafArt } from '../ui/Art';
import { Button, Toggle } from '../ui/kit';
import { Overlay } from '../ui/Overlay';
import { C, SHAPE, text } from '../ui/theme';
import { EASY_TEXT } from './settings';

/** Learn by doing on a small planet where nothing can go wrong. */
const LESSONS = [
  { title: 'Tap to fly high', body: 'Collect 3 drops of dew.' },
  { title: 'Tap to fly low', body: 'Pass over 3 beds to water them.' },
  { title: 'Mind the rocks', body: 'Change orbit to pass 3 of them.' },
  { title: 'Now make it bloom', body: 'Dew up high, beds down low. Fill all the pips.' },
];
const ROUTE = [0];

export default function Tutorial() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { progress, settings, setSettings, getProgress, setProgress, calm, play, buzz } = useApp();
  const game = useRef<GameHandle>(null);
  const [hud, setHud] = useState<Hud>(FIRST_HUD);
  const [hint, setHint] = useState('');
  const phase = useRef(FIRST_HUD.phase);

  const onEvents = useCallback((events: GameEvent[], h: Hud) => {
    setHud(h);
    phase.current = h.phase;
    for (const e of events) {
      if (e === 'up' || e === 'down' || e === 'dew' || e === 'water' || e === 'bloom') play(e);
      if (e === 'dew' || e === 'water') { buzz('light'); setHint(''); }
      if (e === 'dry') { play('dry'); setHint('The can is empty. Fly high for dew first.'); }
      if (e === 'bump') { play('bump'); buzz('heavy'); setHint('Oops, no harm done. Change orbit a little sooner.'); }
      if (e === 'lesson') { play('clean'); buzz('success'); setHint(''); }
      if (e === 'done') { play('planet'); buzz('success'); }
    }
  }, [play, buzz]);
  const go = () => { setProgress({ ...getProgress(), tutorialDone: true }); router.replace('/play'); };

  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s !== 'active') game.current?.pause(); });
    return () => sub.remove();
  }, []);
  useFocusEffect(useCallback(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase.current !== 'playing') return false;
      game.current?.pause();
      return true;
    });
    return () => sub.remove();
  }, []));

  const lesson = LESSONS[Math.min(hud.lesson, 3)];
  const ready = hud.phase === 'ready';
  const tally = !ready && hud.lesson < 3 ? `${hud.lessonCount} of 3` : '';
  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <GameView ref={game} mode="tutorial" skin={progress.skin} calm={calm} route={ROUTE} onEvents={onEvents} />
      {hud.phase === 'ready' || hud.phase === 'playing' ? (
        <View pointerEvents="box-none" style={[s.top, { paddingTop: insets.top + 10 }]}>
          <Animated.View key={hud.lesson} entering={calm ? undefined : FadeInUp.duration(220)} pointerEvents="none" style={s.tip} accessibilityLiveRegion="polite">
            <View style={{ flexDirection: 'row', gap: 5 }} accessible accessibilityLabel={`Step ${hud.lesson + 1} of 4`}>{LESSONS.map((_, i) => <LeafArt key={i} size={14} lost={i >= hud.lesson} />)}<Text allowFontScaling={false} style={[text.strong, { fontSize: 13, lineHeight: 15, marginLeft: 4, color: C.primary }]}>{tally}</Text></View>
            <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[text.title, { fontSize: 21 }]}>{ready ? 'Meet Spout' : lesson.title}</Text>
            <Text numberOfLines={2} maxFontSizeMultiplier={1.15} style={[text.body, { fontSize: 15, lineHeight: 19 }]}>{ready ? 'It circles on its own. Tap anywhere to begin.' : hint || lesson.body}</Text>
          </Animated.View>
          <Button label="Skip" onPress={go} style={{ width: 76 }} />
        </View>
      ) : null}
      {hud.phase === 'paused' ? (
        <Overlay calm={calm}>
          <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>Paused</Text>
          <Button kind="primary" big label="Resume" onPress={() => game.current?.resume()} />
          <Button kind="soft" label="Home" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </Overlay>
      ) : null}
      {hud.phase === 'done' ? (
        <Overlay calm={calm}>
          <Text accessibilityRole="header" style={[text.title, { textAlign: 'center' }]}>It bloomed!</Text>
          <Text style={text.body}><Text style={text.strong}>Three clean laps earn three stars.</Text> A clean lap waters every thirsty bed without a bump.</Text>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><LeafArt size={34} /><Text style={[text.body, { flex: 1 }]}><Text style={text.strong}>You carry three leaves.</Text> A bump costs one. A finished planet gives one back.</Text></View>
          <Toggle label="Easy mode" detail={EASY_TEXT} value={settings.easy} onChange={(easy) => setSettings({ ...settings, easy })} />
          <Button big kind="primary" label="Play" onPress={go} />
        </Overlay>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'center', gap: 10 },
  tip: { flex: 1, maxWidth: 480, backgroundColor: C.paper, borderColor: C.line, borderWidth: 2, paddingHorizontal: 14, paddingVertical: 8, gap: 2, ...SHAPE.button },
});

import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { grownCount, planRoute } from '../engine/meta';
import { PLANETS } from '../engine/planets';
import { useApp } from '../state/AppState';
import { Atmosphere, Face, PlanetPortrait, RockArt, Sky, Spout, StarArt } from '../ui/Art';
import { Button, Icon, IconButton } from '../ui/kit';
import { DewCount } from '../ui/Page';
import { C, F } from '../ui/theme';

const TITLE = [...'BLOOMAROUND'];

/** The title grows around a little garden planet while Spout flies its rounds. */
export default function Home() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { progress, calm } = useApp();
  const grown = PLANETS.filter((p) => progress.galaxy[p.id]);
  const shown = grown[grown.length - 1] ?? PLANETS[0];
  const next = PLANETS[planRoute(progress)[0]];
  const menu = 212 + insets.bottom; // height of the buttons below the world
  const top = insets.top + 66;
  const room = height - top - menu;
  // The world is a circle of radius 1 (title included) that fits the room above the buttons.
  const unit = Math.min(width * 0.485, room * 0.5, 330);
  const cy = top + room / 2;
  const planet = unit * 1.06;
  const spin = useSharedValue(0);
  const fly = useSharedValue(0);
  useEffect(() => {
    spin.value = calm ? 0 : withRepeat(withTiming(360, { duration: 90000, easing: Easing.linear }), -1);
    fly.value = calm ? 0.09 : withRepeat(withTiming(1, { duration: 9000, easing: Easing.linear }), -1);
  }, [calm, spin, fly]);
  const turning = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.value}deg` }] }));
  const size = unit * 0.34;
  const orbit = useAnimatedStyle(() => {
    const a = fly.value * Math.PI * 2 + 0.2;
    const r = unit * (0.63 + 0.012 * Math.sin(a * 6));
    return { transform: [{ translateX: width / 2 + Math.cos(a) * r - size / 2 }, { translateY: cy + Math.sin(a) * r - size / 2 }, { rotate: `${a + Math.PI / 2}rad` }] };
  });
  const letter = unit * 0.27;
  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><Sky width={width} height={height} /></View>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <View style={{ position: 'absolute', left: width / 2 - unit, top: cy - unit }}><Atmosphere color={shown.leaf} size={unit * 2} /></View>
        <Animated.View style={[{ position: 'absolute', left: (width - planet) / 2, top: cy - planet / 2 }, turning]}><PlanetPortrait p={shown} size={planet} stars={3} beds={9} face={false} /></Animated.View>
        <View style={{ position: 'absolute', left: (width - planet * 0.4) / 2, top: cy - planet * 0.13 }}><Face mood={2} size={planet * 0.4} /></View>
        <View style={{ position: 'absolute', left: width / 2 - unit * 0.98, top: cy + unit * 0.5, transform: [{ rotate: '-20deg' }] }}><RockArt kind={1} size={unit * 0.24} /></View>
        <View accessible accessibilityRole="header" accessibilityLabel="Bloomaround" style={{ position: 'absolute', left: width / 2, top: cy, width: 0, height: 0 }}>
          {TITLE.map((l, i) => (
            <View key={i} style={{ position: 'absolute', width: 0, height: 0, alignItems: 'center', transform: [{ rotate: `${(i - 5) * 15.2}deg` }] }}>
              <View style={{ position: 'absolute', top: -unit * 1.0, left: -letter, width: letter * 2, alignItems: 'center' }}>
                <Text allowFontScaling={false} style={{ fontFamily: F.display, fontSize: letter, lineHeight: letter * 1.2, color: i % 3 === 1 ? C.accent : i % 3 === 2 ? C.sun : C.primary, textShadowColor: C.night, textShadowOffset: { width: 0, height: letter * 0.07 }, textShadowRadius: 1 }}>{l}</Text>
              </View>
            </View>
          ))}
        </View>
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: size, height: size }, orbit]}><Spout size={size} skin={progress.skin} /></Animated.View>
      </View>
      <View style={[s.top, { paddingTop: insets.top + 12 }]}>
        <DewCount />
        <IconButton icon="gear" label="Settings" onPress={() => router.push('/settings')} />
      </View>
      <View style={[s.bottom, { paddingBottom: insets.bottom + 18 }]}>
        <View style={s.menu}>
          <Button big kind="primary" label="Play" detail={progress.tutorialDone ? `Next to grow: ${next.name}` : 'Learn to fly first'} onPress={() => router.push(progress.tutorialDone ? '/play' : '/tutorial')} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button style={s.third} label="Galaxy" onPress={() => router.push('/galaxy')}><PlanetPortrait p={shown} size={36} stars={3} beds={5} face={false} /></Button>
            <Button style={s.third} label="Cans" onPress={() => router.push('/cans')}><Spout size={34} skin={progress.skin} /></Button>
            <Button style={s.third} label="Missions" onPress={() => router.push('/missions')}><View style={{ height: 34, justifyContent: 'center' }}><Icon name="check" size={28} color={C.primary} /></View></Button>
          </View>
          <View style={s.line}>
            <StarArt size={16} /><Text maxFontSizeMultiplier={1.2} style={s.small}>{progress.best > 0 ? `Best ${progress.best.toLocaleString()}` : 'No trips yet'}  ·  {grownCount(progress)} of {PLANETS.length} planets grown</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 18 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, alignItems: 'center' },
  menu: { width: '100%', maxWidth: 460, gap: 10 },
  third: { flex: 1, minWidth: 0 },
  line: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  small: { fontFamily: F.body, fontSize: 14, color: C.inkSoft },
});

import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { grownCount, planRoute, totalStars } from '../engine/meta';
import { GALAXY, PLANETS } from '../engine/planets';
import { useApp } from '../state/AppState';
import { PlanetPortrait, StarArt, Stars } from '../ui/Art';
import { Button } from '../ui/kit';
import { Page } from '../ui/Page';
import { C, F, SHAPE, text } from '../ui/theme';

/** Every planet you have grown, packed like the seeds of a sunflower. Tap one to see it or start a trip there. */
export default function Galaxy() {
  const { progress, play, tapHaptic } = useApp();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [chosen, setChosen] = useState(() => planRoute(progress)[0]);
  const map = Math.min(width - 16, 620, Math.max(300, height - 330 - insets.top - insets.bottom));
  const dot = map * 0.148;
  const p = PLANETS[chosen];
  const stars = progress.galaxy[p.id] ?? 0;
  return (
    <Page title="Galaxy" right={<View style={s.total} accessible accessibilityLabel={`${totalStars(progress)} of ${PLANETS.length * 3} stars`}><StarArt size={20} /><Text allowFontScaling={false} style={s.totalText}>{totalStars(progress)}/{PLANETS.length * 3}</Text></View>}
      footer={(
        <View style={[s.footer, { paddingBottom: insets.bottom + 14 }]}>
          <View style={s.panel}>
            <PlanetPortrait p={p} size={76} stars={stars} />
            <View style={{ flex: 1, gap: 5 }}>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[text.title, { fontSize: 22 }]}>{p.name}</Text>
              <Stars earned={stars} size={18} />
            </View>
            <Button kind="primary" label="Visit" style={{ width: 84 }} onPress={() => router.replace(progress.tutorialDone ? { pathname: '/play', params: { from: String(chosen) } } : '/tutorial')} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[text.body, { width: '100%', textAlign: 'center', fontSize: 14, lineHeight: 18 }]}>{stars ? `Covered in ${p.plant}` : `Bare for now. It longs for ${p.plant}.`}</Text>
          </View>
        </View>
      )}>
      <Text style={[text.body, { textAlign: 'center', fontSize: 14 }]}>{grownCount(progress)} of {PLANETS.length} grown. Tap one to visit.</Text>
      <View style={{ width: map, height: map, alignSelf: 'center' }}>
        {PLANETS.map((q, i) => {
          const got = progress.galaxy[q.id] ?? 0;
          return (
            <Pressable key={q.id} accessibilityRole="button" accessibilityState={{ selected: i === chosen }} accessibilityLabel={`${q.name}, ${got ? `${got} of 3 stars` : 'not grown yet'}`}
              onPress={() => { tapHaptic(); play('tap'); setChosen(i); }} hitSlop={2}
              style={[s.planet, { width: dot * 1.12, height: dot * 1.12, left: map / 2 + (GALAXY[i].x * map) / 2 - dot * 0.56, top: map / 2 + (GALAXY[i].y * map) / 2 - dot * 0.56, borderColor: i === chosen ? C.sun : 'transparent' }]}>
              <View style={{ opacity: got ? 1 : 0.5 }}><PlanetPortrait p={q} size={dot} stars={got} beds={5} face={false} /></View>
              {got ? <View style={s.pips}>{Array.from({ length: got }, (_, k) => <StarArt key={k} size={Math.max(8, dot * 0.2)} />)}</View> : null}
            </Pressable>
          );
        })}
      </View>
    </Page>
  );
}

const s = StyleSheet.create({
  total: { flexDirection: 'row', gap: 5, alignItems: 'center' },
  totalText: { fontFamily: F.bold, fontSize: 17, color: C.ink },
  planet: { position: 'absolute', borderRadius: 99, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  pips: { position: 'absolute', flexDirection: 'row' },
  footer: { paddingHorizontal: 14, paddingTop: 6, alignItems: 'center' },
  panel: { width: '100%', maxWidth: 560, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, padding: 12, backgroundColor: C.paper, borderColor: C.line, borderWidth: 2, ...SHAPE.card },
});

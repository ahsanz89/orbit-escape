import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SKINS, chooseSkin } from '../engine/meta';
import { useApp } from '../state/AppState';
import { DewArt, Spout } from '../ui/Art';
import { Button } from '../ui/kit';
import { DewCount, Page } from '../ui/Page';
import { C, F, SHAPE, text } from '../ui/theme';

export default function Cans() {
  const { progress, getProgress, setProgress, play, buzz } = useApp();
  const [short, setShort] = useState<number | null>(null);
  const pick = (i: number) => {
    const owned = progress.unlocked.includes(i);
    const next = chooseSkin(getProgress(), i);
    setShort(next ? null : i);
    if (!next) { play('dry'); return; }
    setProgress(next);
    if (!owned) { play('clean'); buzz('success'); }
  };
  return (
    <Page title="Cans" right={<DewCount />}>
      <Text style={text.body}>Every drop of dew you collect counts here. Cans only change how you look.</Text>
      <View style={s.grid}>
        {SKINS.map((k, i) => {
          const owned = progress.unlocked.includes(i);
          const on = progress.skin === i;
          return (
            <View key={k.name} style={[s.cell, on && { borderColor: C.primary }]}>
              <Spout size={84} skin={i} />
              <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={s.name}>{k.name}</Text>
              <View style={s.cost}>
                {owned ? <Text style={s.small}>{on ? 'Flying now' : 'Yours'}</Text>
                  : <><DewArt size={16} /><Text style={s.small}>{short === i ? `${k.cost - progress.coins} more to go` : k.cost}</Text></>}
              </View>
              <Button style={{ alignSelf: 'stretch' }} kind={on ? 'soft' : owned ? 'primary' : 'action'} disabled={on} label={on ? 'In use' : owned ? 'Use' : 'Get'} onPress={() => pick(i)} />
            </View>
          );
        })}
      </View>
    </Page>
  );
}
const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  cell: { flexGrow: 1, flexBasis: '45%', maxWidth: '49%', alignItems: 'center', gap: 6, padding: 12, backgroundColor: C.paper, borderWidth: 2, borderColor: C.line, ...SHAPE.card },
  name: { fontFamily: F.display, fontSize: 19, color: C.ink },
  cost: { flexDirection: 'row', alignItems: 'center', gap: 4, height: 22 },
  small: { fontFamily: F.bold, fontSize: 14, color: C.inkSoft },
});

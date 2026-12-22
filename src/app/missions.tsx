import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MISSIONS, activeMissions } from '../engine/meta';
import { useApp } from '../state/AppState';
import { DewArt } from '../ui/Art';
import { Bar, Card, Icon } from '../ui/kit';
import { Page } from '../ui/Page';
import { C, text } from '../ui/theme';

export default function Missions() {
  const { progress } = useApp();
  const active = activeMissions(progress);
  const done = MISSIONS.filter((m) => (progress.missions[m.id] ?? 0) >= m.target);
  return (
    <Page title="Missions">
      <Text style={text.body}>Each one is for a single trip. Finish one and the next takes its place.</Text>
      {active.map((m) => (
        <Card key={m.id} style={{ gap: 10 }}>
          <View style={s.row}><Text style={[text.strong, { flex: 1, fontSize: 18 }]}>{m.label}</Text><DewArt size={20} /><Text style={text.strong}>{m.reward}</Text></View>
          <Bar value={progress.missions[m.id] ?? 0} target={m.target} />
          <Text style={[text.body, { fontSize: 14 }]}>Best so far: {(progress.missions[m.id] ?? 0).toLocaleString()} of {m.target.toLocaleString()}</Text>
        </Card>
      ))}
      {active.length === 0 ? <Card><Text style={text.strong}>All missions complete!</Text><Text style={text.body}>Now see how many planets you can take to three stars.</Text></Card> : null}
      {done.length > 0 ? <Text style={text.strong}>{done.length} of {MISSIONS.length} complete</Text> : null}
      {done.map((m) => <View key={m.id} style={s.row}><Icon name="check" size={18} color={C.good} /><Text style={text.body}>{m.label}</Text></View>)}
    </Page>
  );
}
const s = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 8 } });

import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';
import { openPrivacyPolicy } from '../privacy';
import { useApp } from '../state/AppState';
import { Button, Card, Toggle } from '../ui/kit';
import { Page } from '../ui/Page';
import { text } from '../ui/theme';

export const EASY_TEXT = 'Slower flight, fewer rocks, and a can that slowly refills. Bumps never end the trip. It lasts five planets.';

export default function Settings() {
  const { settings, setSettings } = useApp();
  const router = useRouter();
  const set = (k: keyof typeof settings) => (v: boolean) => setSettings({ ...settings, [k]: v });
  return (
    <Page title="Settings">
      <Card>
        <Toggle label="Easy mode" detail={EASY_TEXT} value={settings.easy} onChange={set('easy')} />
        <Toggle label="Sound" detail="Drips, chimes and bumps" value={settings.sound} onChange={set('sound')} />
        <Toggle label="Music" detail="A slow waltz for flying in circles" value={settings.music} onChange={set('music')} />
        <Toggle label="Vibration" detail="A small buzz on taps and bumps" value={settings.haptics} onChange={set('haptics')} />
        <Toggle label="Fewer effects" detail="No shaking, sparkles or spinning" value={settings.reduceEffects} onChange={set('reduceEffects')} />
      </Card>
      <Button label="Fly the tutorial again" onPress={() => router.push('/tutorial')} />
      <Button label="Privacy policy" onPress={openPrivacyPolicy} />
      <Card><Text style={text.body}>{Constants.expoConfig?.name} {Constants.expoConfig?.version}. Plays offline. No ads, no account, and nothing is sent to us.</Text></Card>
    </Page>
  );
}

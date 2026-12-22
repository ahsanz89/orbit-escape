import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import { Card, IconButton, Toggle } from '../ui/kit';
import { text } from '../ui/theme';

export default function Settings() {
  const { settings, setSettings } = useApp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const set = (k: keyof typeof settings) => (v: boolean) => setSettings({ ...settings, [k]: v });
  return (
    <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 28, gap: 14, width: '100%', maxWidth: 560, alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text accessibilityRole="header" style={text.title}>Settings</Text>
      </View>
      <Card>
        <Toggle label="Easy mode" detail="Say exactly what it changes" value={settings.easy} onChange={set('easy')} />
        <Toggle label="Sound" detail="Name this game's sounds" value={settings.sound} onChange={set('sound')} />
        <Toggle label="Music" detail="Background tune" value={settings.music} onChange={set('music')} />
        <Toggle label="Vibration" detail="Small buzz on taps and hits" value={settings.haptics} onChange={set('haptics')} />
        <Toggle label="Fewer effects" detail="No screen shake or sparks" value={settings.reduceEffects} onChange={set('reduceEffects')} />
      </Card>
      <Card><Text style={text.body}>{Constants.expoConfig?.name} {Constants.expoConfig?.version}. Plays offline. No ads, no account, and nothing is sent to us.</Text></Card>
    </ScrollView>
  );
}

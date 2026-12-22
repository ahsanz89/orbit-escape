import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import { DewArt, Sky } from './Art';
import { IconButton } from './kit';
import { C, F, SHAPE, text } from './theme';

export function DewCount() {
  const { progress } = useApp();
  return (
    <View style={s.chip} accessible accessibilityLabel={`${progress.coins} dew`}>
      <DewArt size={24} /><Text allowFontScaling={false} style={s.count}>{progress.coins.toLocaleString()}</Text>
    </View>
  );
}

/** A menu screen under the night sky. */
export function Page({ title, right, children, footer }: { title: string; right?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  return (
    <View style={{ flex: 1, backgroundColor: C.night }}>
      <View style={StyleSheet.absoluteFill} pointerEvents="none"><Sky dim width={width} height={height} /></View>
      <View style={[s.head, { paddingTop: insets.top + 12 }]}>
        <IconButton icon="back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[text.title, { flex: 1 }]}>{title}</Text>
        {right}
      </View>
      <ScrollView contentContainerStyle={[s.body, { paddingBottom: insets.bottom + 28 }]}>{children}</ScrollView>
      {footer}
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingBottom: 12, width: '100%', maxWidth: 640, alignSelf: 'center' },
  body: { paddingHorizontal: 18, gap: 14, width: '100%', maxWidth: 640, alignSelf: 'center' },
  chip: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 13, backgroundColor: C.paper, borderWidth: 2, borderColor: C.line, ...SHAPE.icon },
  count: { fontFamily: F.bold, fontSize: 18, color: C.ink },
});

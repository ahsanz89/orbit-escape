import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { Card } from './kit';

/** Dims the game and shows a card that scrolls if the screen is too short for it. */
export function Overlay({ calm, children }: { calm: boolean; children: React.ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(140)} style={s.overlay}>
      <ScrollView style={{ width: '100%' }} contentContainerStyle={s.scroll}>
        <Animated.View entering={calm ? undefined : FadeInDown.duration(260)} style={{ width: '100%', maxWidth: 400 }}><Card style={{ gap: 11 }}>{children}</Card></Animated.View>
      </ScrollView>
    </Animated.View>
  );
}
export const Row = ({ children }: { children: React.ReactNode }) => <View style={{ flexDirection: 'row', gap: 10 }}>{children}</View>;
const s = StyleSheet.create({
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: '#0D0620B8' },
  scroll: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 14 },
});

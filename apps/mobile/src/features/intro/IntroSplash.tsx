import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useAssets } from 'expo-asset';
import { usePathname } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useNativeMap } from '../../lib/native-map-context';
import { IntroShip } from './IntroShip';

export function resetIntro() { /* The native introduction belongs to a cold launch only. */ }
export function IntroSplash() {
  const map = useNativeMap(); const path = usePathname(); const inset = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [visible, setVisible] = useState(() => path === '/' || path === '/index');
  const [slow, setSlow] = useState(false);
  const [assets, assetError] = useAssets([require('../../../public/images/logo-corsica-ferries-detoure.png'), require('../../../public/images/logo-coque.png'), require('../../../public/images/tete-de-maure.png')]);
  const opacity = useRef(new Animated.Value(1)).current;
  const sail = useRef(new Animated.Value(0)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const wave = useRef(new Animated.Value(0)).current;
  const shipWidth = Math.min(width * .9, 440);
  useEffect(() => {
    if (!visible || map.reduceMotion) return;
    const crossing = Animated.timing(sail, { toValue: 1, duration: 1800, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    const rocking = Animated.loop(Animated.sequence([Animated.timing(bob, { toValue: 1, duration: 1200, useNativeDriver: true }), Animated.timing(bob, { toValue: 0, duration: 1200, useNativeDriver: true })]));
    const waves = Animated.loop(Animated.timing(wave, { toValue: 1, duration: 2200, easing: Easing.linear, useNativeDriver: true }));
    crossing.start(); rocking.start(); waves.start();
    return () => { crossing.stop(); rocking.stop(); waves.stop(); };
  }, [visible, map.reduceMotion, sail, bob, wave]);
  useEffect(() => {
    if (!visible || map.sceneStatus === 'loading' || (!assets && !assetError)) return;
    const fade = Animated.timing(opacity, { toValue: 0, duration: map.reduceMotion ? 0 : 220, useNativeDriver: true });
    fade.start(({ finished }) => { if (finished) setVisible(false); });
    return () => fade.stop();
  }, [visible, map.sceneStatus, assets, assetError, map.reduceMotion, opacity]);
  useEffect(() => { if (!visible) return; const timer = setTimeout(() => setSlow(true), 8000); return () => clearTimeout(timer); }, [visible]);
  if (!visible) return null;
  return <Animated.View pointerEvents={map.sceneStatus === 'loading' ? 'auto' : 'none'} accessibilityViewIsModal={map.sceneStatus === 'loading'} accessibilityElementsHidden={map.sceneStatus !== 'loading'} importantForAccessibility={map.sceneStatus === 'loading' ? 'yes' : 'no-hide-descendants'} style={[StyleSheet.absoluteFill, styles.screen, { opacity }]}>
    <View style={[styles.brand, { top: Math.max(inset.top + 44, height * .18) }]}>
      <Image source={require('../../../public/images/logo-corsica-ferries-detoure.png')} accessibilityLabel="Corsica Ferries" resizeMode="contain" style={{ width: Math.min(width - 72, 360), height: 108 }} />
      <Text style={styles.welcome}>Bienvenue à bord</Text>
    </View>
    <View style={styles.sea} />
    <Animated.View accessible={false} style={{ position: 'absolute', top: height * .58 - shipWidth * .30, left: (width - shipWidth) / 2, width: shipWidth, height: shipWidth * .343, transform: map.reduceMotion ? [] : [{ translateX: sail.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }, { translateY: bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }}><IntroShip /></Animated.View>
    <Animated.View accessible={false} style={{ position: 'absolute', top: height * .58 - 20, width: width * 1.3, height: 42, transform: map.reduceMotion ? [] : [{ translateX: wave.interpolate({ inputRange: [0, 1], outputRange: [0, -width * .15] }) }] }}>
      <Svg width="100%" height="100%" viewBox="0 0 1200 60" preserveAspectRatio="none"><Path d="M 0 30 Q 75 10 150 30 T 300 30 T 450 30 T 600 30 T 750 30 T 900 30 T 1050 30 T 1200 30 V 60 H 0 Z" fill="#252B6A" /></Svg>
    </Animated.View>
    <View style={[styles.status, { bottom: Math.max(inset.bottom + 32, height * .13) }]}>
      <ActivityIndicator color="#FFFFFF" size="small" />
      <Text accessibilityLiveRegion="polite" style={styles.statusText}>Préparation de votre navire…</Text>
      {slow && <Pressable accessibilityRole="button" onPress={map.failScene} style={styles.skip}><Text style={styles.skipText}>Continuer avec le plan 2D</Text></Pressable>}
    </View>
  </Animated.View>;
}
const styles = StyleSheet.create({
  screen: { backgroundColor: '#FFED00', zIndex: 1000, elevation: 30 }, brand: { position: 'absolute', alignSelf: 'center', alignItems: 'center', gap: 8 },
  welcome: { color: '#252B6A', fontSize: 20, fontWeight: '700' }, sea: { position: 'absolute', top: '58%', bottom: 0, left: 0, right: 0, backgroundColor: '#252B6A' },
  status: { position: 'absolute', left: 24, right: 24, alignItems: 'center', gap: 14 }, statusText: { color: '#FFFFFF', fontSize: 17, textAlign: 'center' },
  skip: { minHeight: 48, paddingVertical: 12, paddingHorizontal: 16, justifyContent: 'center' }, skipText: { color: '#FFFFFF', fontSize: 17, textDecorationLine: 'underline' },
});

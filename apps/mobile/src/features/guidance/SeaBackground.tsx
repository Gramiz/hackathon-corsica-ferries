import React, { memo } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg';

/** Fond marine à vagues de la carte : mêmes couleurs, halos et motif que `.home-page` sur le web. */
export const SeaBackground = memo(function SeaBackground() {
  const { width, height } = useWindowDimensions();
  return <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { backgroundColor: '#1F2560' }]}>
    <Svg width={width} height={height}>
      <Defs>
        <LinearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1F2560" />
          <Stop offset=".55" stopColor="#252B6A" />
          <Stop offset="1" stopColor="#1A1F52" />
        </LinearGradient>
        <RadialGradient id="glowTop">
          <Stop offset="0" stopColor="#4860C4" stopOpacity={.45} />
          <Stop offset="1" stopColor="#4860C4" stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id="glowLeft">
          <Stop offset="0" stopColor="#3446A0" stopOpacity={.35} />
          <Stop offset="1" stopColor="#3446A0" stopOpacity={0} />
        </RadialGradient>
        <Pattern id="waves" width="160" height="40" patternUnits="userSpaceOnUse">
          {/* Un peu plus marqué que sur le web (.045), invisible à cette taille d'écran. */}
          <Path d="M0 20 C 20 8 40 8 60 20 S 100 32 120 20 S 150 10 160 20" fill="none" stroke="#FFFFFF" strokeOpacity={.11} strokeWidth={1.4} />
        </Pattern>
      </Defs>
      <Rect width={width} height={height} fill="url(#sea)" />
      <Ellipse cx={width * .85} cy={height * .08} rx={width * .49} ry={height * .315} fill="url(#glowTop)" />
      <Ellipse cx={0} cy={height * .6} rx={width * .42} ry={height * .28} fill="url(#glowLeft)" />
      <Rect width={width} height={height} fill="url(#waves)" />
    </Svg>
  </View>;
});

import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { cabins, deckLayout, shipPois, type ShipDeckId } from '@corsica/shared';
import { useColors } from '../../theme';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { RoundButton } from '../reservation/components';

const x = (n: number) => (n + 16) / 32 * 1000;
const y = (n: number) => n / 5.8 * 180 + 90;
/** Same surveyed geometry as the web guide, rotated bow-up for a phone. */
export function NativeDeckPlan({ deck, guide, onPoi, top, bottom }: { deck: ShipDeckId; guide: GuideOverlayData; onPoi: (id: string) => void; top: number; bottom: number }) {
  const c = useColors(); const { width, height } = useWindowDimensions();
  const [zoom, setZoom] = useState(1);
  const vertical = useRef<React.ComponentRef<typeof ScrollView>>(null); const horizontal = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const plan = useMemo(() => deckLayout(deck), [deck]);
  const scale = Math.max(1, (width - 32) / 208) * zoom;
  const focus = guide.here ?? guide.target ?? guide.route[0];
  const center = useCallback(() => {
    if (!focus) return;
    const usefulHeight = Math.max(120, height - top - bottom);
    vertical.current?.scrollTo({ y: Math.max(0, (1054 - focus.x) * scale - usefulHeight / 2), animated: false });
    horizontal.current?.scrollTo({ x: Math.max(0, (focus.y + 14) * scale - width / 2), animated: false });
  }, [focus?.x, focus?.y, scale, height, width, top, bottom]);
  useLayoutEffect(center, [deck, center]);
  const outline = `M ${plan.outline.map(([a, b]) => `${x(a)} ${y(b)}`).join(' L ')} Z`;
  const rect = (r: { x0: number; x1: number; z0: number; z1: number }) => ({ x: x(r.x0), y: y(r.z0), width: x(r.x1) - x(r.x0), height: y(r.z1) - y(r.z0) });
  return <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background, overflow: 'hidden' }]}>
    <ScrollView ref={vertical} onContentSizeChange={center} nestedScrollEnabled contentContainerStyle={{ alignItems: 'center', paddingTop: top, paddingBottom: bottom }}>
      <ScrollView ref={horizontal} horizontal nestedScrollEnabled onContentSizeChange={center} contentContainerStyle={{ minWidth: width, justifyContent: 'center' }}>
        <Svg width={208 * scale} height={1066 * scale} viewBox="-14 -12 208 1066" accessibilityLabel={`Plan du pont ${deck}. Le trajet est aussi disponible sous forme d’étapes.`}>
          <G transform="translate(0 1042) rotate(-90)">
            <Path d={outline} fill={c.surface} stroke={c.line} />
            {plan.rooms.map(room => <Rect key={room.id} {...rect(room)} fill={c.muted} stroke={c.line} strokeWidth={.5} />)}
            {plan.blocks.map((r, i) => <Rect key={`b${i}`} {...rect(r)} fill={c.secondary} />)}
            {plan.partitions.map((p, i) => <Path key={`p${i}`} d={`M ${x(p.x0)} ${y(p.z0)} L ${x(p.x1)} ${y(p.z1)}`} stroke={c.secondary} strokeWidth={.7} />)}
            {plan.cages.map(cage => <Rect key={cage.id} {...rect(cage)} fill={c.muted} stroke={c.secondary} strokeWidth={.5} />)}
            {cabins.filter(cabin => String(cabin.deck) === deck).map(cabin => <Rect key={cabin.id} x={cabin.x} y={cabin.y} width={cabin.width} height={cabin.height} fill={c.surface} stroke={c.line} strokeWidth={.5} />)}
            {guide.route.length > 1 && <Polyline points={guide.route.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={c.primary} strokeWidth={3} strokeLinejoin="round" />}
            {shipPois.filter(poi => poi.deck === deck && !['access', 'exit'].includes(poi.category)).map(poi => <G key={poi.id} onPress={() => onPoi(poi.id)} accessibilityRole="button" accessibilityLabel={poi.label}>
              <Circle cx={poi.x} cy={poi.y} r={14} fill={c.surface} /><Circle cx={poi.x} cy={poi.y} r={3.5} fill={c.primary} />
              <SvgText x={poi.x + 7} y={poi.y} fontSize={5} fill={c.ink} rotation={90} origin={`${poi.x + 7}, ${poi.y}`}>{poi.shortLabel}</SvgText>
            </G>)}
            {guide.target && <Circle cx={guide.target.x} cy={guide.target.y} r={5} fill={c.accent} stroke={c.onAccent} />}
            {guide.here && <><Circle cx={guide.here.x} cy={guide.here.y} r={9} fill="#0A74DA" opacity={.2} /><Circle cx={guide.here.x} cy={guide.here.y} r={4} fill="#0A74DA" stroke="#FFFFFF" /></>}
          </G>
        </Svg>
      </ScrollView>
    </ScrollView>
    <View style={{ position: 'absolute', right: 16, top: top + 8, gap: 8, zIndex: 5 }}>
      <RoundButton icon="plus" label="Agrandir le plan" onPress={() => setZoom(value => Math.min(3, value * 1.3))} disabled={zoom >= 3} />
      <RoundButton icon="minus" label="Réduire le plan" onPress={() => setZoom(value => Math.max(.6, value / 1.3))} disabled={zoom <= .6} />
    </View>
  </View>;
}

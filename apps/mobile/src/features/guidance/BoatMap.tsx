import React from 'react';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Path, Rect, Text as SvgText, Line, Circle, Polyline } from 'react-native-svg';
import { boat, nodes, formatPrice, type Cabin, type Deck, type Route } from '@corsica/shared';
import { useColors } from '../../theme';

export function BoatMap({ deck, cabins, occupied, selected = [], onSelect, route }: { deck: Deck; cabins: Cabin[]; occupied: string[]; selected?: string[]; onSelect?: (cabin: Cabin) => void; route?: Route | null }) {
  const c = useColors();
  const width = Math.min(useWindowDimensions().width - 40, 660);
  const points = route?.nodeIds.map(id => nodes.find(n => n.id === id)).filter(n => n?.deck === deck).map(n => `${n!.x},${n!.y}`).join(' ');
  return <View style={{ backgroundColor: c.surface, borderRadius: 18, overflow: 'hidden' }}>
    <Svg width="100%" height={Math.min(width * 0.4, 280)} viewBox={boat.viewBox} accessibilityLabel={`Plan simplifié du pont ${deck}. Les mêmes cabines sont accessibles dans la liste sous le plan.`}>
      <Path d="M20 3 L930 3 Q995 3 1020 95 Q995 182 930 182 L20 182 Q5 182 5 165 L5 20 Q5 3 20 3Z" fill={c.background} stroke={c.line} strokeWidth={2} />
      <SvgText x={970} y={96} textAnchor="middle" fontSize={10} fontWeight="600" fill={c.secondary}>AVANT</SvgText>
      <Line x1={290} x2={900} y1={96} y2={96} stroke={c.line} strokeWidth={18} strokeLinecap="round" />
      {points && <Polyline points={points} fill="none" stroke={c.primary} strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />}
      {cabins.filter(cabin => cabin.deck === deck).map(cabin => {
        const chosen = selected.includes(cabin.id);
        const taken = occupied.includes(cabin.id) && !chosen;
        return <React.Fragment key={cabin.id}>
          <Rect x={cabin.x} y={cabin.y} width={cabin.width} height={cabin.height} rx={1} fill={chosen ? c.accent : taken ? c.muted : c.surface} stroke={chosen ? c.onAccent : c.line} strokeWidth={chosen ? 2 : 1} onPress={() => !taken && onSelect?.(cabin)} />
          <SvgText x={cabin.x + cabin.width / 2} y={cabin.y + cabin.height / 2 + 2} textAnchor="middle" fontSize={Math.min(7,cabin.width / 4)} fontWeight="700" fill={chosen ? c.onAccent : c.ink} pointerEvents="none">{cabin.id}{chosen ? ' ✓' : taken ? ' ×' : ''}</SvgText>
          
        </React.Fragment>;
      })}
      {deck === 5 && <Circle cx={650} cy={96} r={7} fill={c.primary} stroke={c.surface} strokeWidth={3} />}
      <SvgText x={36} y={96} textAnchor="middle" fontSize={11} fill={c.secondary}>ARRIÈRE</SvgText>
    </Svg>
  </View>;
}

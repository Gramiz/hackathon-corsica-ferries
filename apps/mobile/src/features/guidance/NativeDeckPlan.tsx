import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, StyleSheet, View, useColorScheme, useWindowDimensions, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { cabins, deckLayout, garageDecks, poiColor, shipPois, type Rect as PlanRect, type ShipDeckId } from '@corsica/shared';
import { useColors } from '../../theme';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';
import { claimsMapGesture } from '../reservation/boat/boat-view';
import { RoundButton } from '../reservation/components';
import { centerPlanView, movePlanView, planScaleRange, zoomPlanView, type PlanBounds, type PlanView } from './deck-plan-view';

// Mêmes unités que le plan web (1000 = longueur du navire), dessinées proue en haut.
const planX = (x: number) => (x + 16) / 32 * 1000;
const planY = (z: number) => z / 5.8 * 180 + 90;
const box = (r: PlanRect) => ({ x: planY(r.z0), y: 1000 - planX(r.x1), width: planY(r.z1) - planY(r.z0), height: planX(r.x1) - planX(r.x0) });

const themes = {
  light: { hull: '#E3E7F2', edge: '#252B6A', wall: '#9AA2BE', block: '#C9CFE0', cabin: '#FFFFFF', cabinEdge: '#AEB7D1', text: '#252B6A', halo: '#FFFFFF',
    rooms: { food: '#FBE3D6', lounge: '#DCE9F4', shop: '#F4DCEB', welcome: '#FFF6A8', kids: '#DCF2E3', quiet: '#E8E2F4', plain: '#D6DBE9' } },
  dark: { hull: '#1A2137', edge: '#BFC5FF', wall: '#6C769B', block: '#39435C', cabin: '#242D48', cabinEdge: '#4A557A', text: '#F4F5FA', halo: '#101526',
    rooms: { food: '#4A2F2A', lounge: '#213B52', shop: '#45263D', welcome: '#4A4518', kids: '#1F4030', quiet: '#342D52', plain: '#2A324A' } },
};
const roomTone: Record<string, keyof typeof themes.light.rooms> = {
  restaurant: 'food', 'self-service': 'food', bar: 'lounge', lounge: 'lounge', seats: 'lounge', shop: 'shop',
  reception: 'welcome', kids: 'kids', conference: 'quiet', toilets: 'quiet',
};
const roomNames: Record<string, string> = {
  restaurant: 'Restaurant', 'self-service': 'Self-service', bar: 'Bar', lounge: 'Salon', seats: 'Fauteuils', shop: 'Boutique',
  reception: 'Réception', kids: 'Enfants', conference: 'Conférence', toilets: 'WC',
};
// Pictogrammes dessinés dans un carré de 16, centré sur (0, 0).
const glyphs: Record<string, string> = {
  food: 'M -4 -6 V -1 Q -4 1 -2.5 1 V 6 M -1 -6 V -1 Q -1 1 -2.5 1 M -2.5 -6 V 1 M 3.5 6 V -6 Q 1 -4 1.5 1 H 3.5',
  lounge: 'M -5 -2 H 3 V 2 Q 3 5 -1 5 Q -5 5 -5 2 Z M 3 -1 Q 6 -1 6 1 Q 6 3 3 3 M -3 -6 V -4 M 1 -6 V -4',
  services: 'M 0 -2 V 5 M 0 -5.5 V -5',
  pets: 'M -3 4 Q 0 -1 3 4 Q 0 6 -3 4 Z M -5 0 V -.5 M -2 -4 V -4.5 M 2 -4 V -4.5 M 5 0 V -.5',
  exit: 'M -1 -5 H -5 V 5 H -1 M -2 0 H 5 M 2 -3 L 5 0 L 2 3',
};

type Cabin = typeof cabins[number];
interface Props {
  deck: ShipDeckId; guide: GuideOverlayData; top: number; bottom: number;
  onPoi: (id: string) => void; onCabin: (id: string) => void;
  /** Cabines du billet, mises en évidence. */
  myCabins: string[]; targetCabin: string | null;
}

function touchSample(event: GestureResponderEvent) {
  const [a, b] = [...event.nativeEvent.touches].sort((first, second) => first.identifier - second.identifier);
  return {
    signature: `${a?.identifier}:${b?.identifier}`,
    x: a ? b ? (a.pageX + b.pageX) / 2 : a.pageX : 0,
    y: a ? b ? (a.pageY + b.pageY) / 2 : a.pageY : 0,
    distance: a && b ? Math.hypot(b.pageX - a.pageX, b.pageY - a.pageY) : 0,
  };
}

/** Plan 2D du pont : un doigt le déplace, deux doigts zooment, un toucher ouvre un lieu ou une cabine. */
export function NativeDeckPlan({ deck, guide, onPoi, onCabin, myCabins, targetCabin, top, bottom }: Props) {
  const colors = useColors(); const theme = themes[useColorScheme() === 'dark' ? 'dark' : 'light'];
  const { width, height } = useWindowDimensions();
  const layout = useMemo(() => deckLayout(deck), [deck]);
  const bounds = useMemo<PlanBounds>(() => {
    const xs = layout.outline.map(([, z]) => planY(z)); const ys = layout.outline.map(([x]) => 1000 - planX(x));
    // Marge pour les mentions « Avant » et « Arrière ».
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys) - 22, y1: Math.max(...ys) + 22 };
  }, [layout]);
  const viewport = { width, height, top, bottom };
  const range = planScaleRange(bounds, viewport);
  const focus = guide.here ?? guide.target ?? guide.route[0] ?? null;
  const focused = () => centerPlanView(focus ? { x: focus.y, y: 1000 - focus.x } : { x: (bounds.x0 + bounds.x1) / 2, y: bounds.y0 + 220 }, range.fitWidth, bounds, viewport);
  const [view, setView] = useState<PlanView>(focused);
  // Taille des textes et niveau de détail : figés pendant le geste, recalculés au lâcher.
  const [detail, setDetail] = useState(view.scale);
  const live = useRef({ view, bounds, viewport }); live.current = { view, bounds, viewport };
  const show = (next: PlanView) => { setView(next); setDetail(next.scale); };
  const frame = useRef('');
  useEffect(() => {
    const key = `${deck}:${focus ? `${Math.round(focus.x / 40)}:${Math.round(focus.y / 40)}` : ''}:${width}:${height}:${top}:${bottom}`;
    if (frame.current && frame.current !== key) show(focused());
    frame.current = key;
  });

  const gesture = useRef({ signature: '', distance: 0, x: 0, y: 0, view });
  const origin = useRef({ x: 0, y: 0 }); const root = useRef<React.ElementRef<typeof View>>(null);
  const moved = useRef(0);
  const responder = useMemo(() => {
    const rebase = (event: GestureResponderEvent) => { gesture.current = { ...touchSample(event), view: live.current.view }; };
    const finish = () => { moved.current = Date.now(); setDetail(live.current.view.scale); };
    return PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, state) => claimsMapGesture(state),
      onPanResponderGrant: rebase,
      onPanResponderStart: rebase,
      onPanResponderMove: event => {
        const sample = touchSample(event); const start = gesture.current;
        if (sample.signature !== start.signature) { rebase(event); return; }
        const factor = sample.distance > 0 && start.distance > 10 ? sample.distance / start.distance : 1;
        const local = (point: { x: number; y: number }) => ({ x: point.x - origin.current.x, y: point.y - origin.current.y });
        const next = movePlanView(start.view, local(start), local(sample), factor, live.current.bounds, live.current.viewport);
        live.current.view = next; setView(next);
      },
      onPanResponderEnd: event => { if (event.nativeEvent.touches.length) rebase(event); },
      onPanResponderRelease: finish, onPanResponderTerminate: finish,
    });
  }, []);

  // Le toucher d'un élément ne doit pas partir à la fin d'un glissement.
  const handlers = useRef({ onPoi, onCabin }); handlers.current = { onPoi, onCabin };
  const press = (action: () => void) => () => { if (Date.now() - moved.current > 200) action(); };

  const content = useMemo(() => {
    const pt = (value: number) => value / detail; // taille constante à l'écran
    const outline = `M ${layout.outline.map(([x, z]) => `${planY(z).toFixed(1)} ${(1000 - planX(x)).toFixed(1)}`).join(' L ')} Z`;
    const level = Number.parseFloat(deck);
    const deckCabins = cabins.filter((cabin: Cabin) => String(cabin.deck) === deck);
    const mine = new Set(myCabins);
    const places = shipPois.filter(poi => poi.deck === deck && poi.category !== 'access');
    // Un nom ne s'affiche que s'il ne recouvre ni un autre repère ni un autre nom ; sinon il apparaît en zoomant.
    // Boîtes en points écran.
    const taken = places.map(poi => ({ id: poi.id, x0: poi.y * detail - 13, x1: poi.y * detail + 13, y0: (1000 - poi.x) * detail - 13, y1: (1000 - poi.x) * detail + 13 }));
    const named = new Set<string>();
    for (const poi of places) {
      if (poi.category === 'exit') continue;
      const cx = poi.y * detail; const cy = (1000 - poi.x) * detail; const half = poi.shortLabel.length * 3.4;
      const area = { id: poi.id, x0: cx - half, x1: cx + half, y0: cy + 13, y1: cy + 26 };
      if (taken.some(other => other.id !== poi.id && area.x0 < other.x1 && area.x1 > other.x0 && area.y0 < other.y1 && area.y1 > other.y0)) continue;
      taken.push(area); named.add(poi.id);
    }
    const label = (key: string, x: number, y: number, text: string, size: number, color: string, weight: '600' | '800' = '600') => <G key={key} pointerEvents="none">
      <SvgText x={x} y={y} fontSize={pt(size)} fontWeight={weight} textAnchor="middle" fill={theme.halo} stroke={theme.halo} strokeWidth={pt(3)}>{text}</SvgText>
      <SvgText x={x} y={y} fontSize={pt(size)} fontWeight={weight} textAnchor="middle" fill={color}>{text}</SvgText>
    </G>;
    return <>
      <Path d={outline} fill={layout.floor ? theme.block : theme.hull} stroke={theme.edge} strokeWidth={pt(2.5)} strokeLinejoin="round" />
      {layout.floor?.map((r, i) => <Rect key={`floor${i}`} {...box(r)} fill={theme.hull} stroke={theme.wall} strokeWidth={pt(1)} />)}
      {garageDecks.find(item => item.deck === deck)?.lanes.map((r, i) => <Rect key={`lane${i}`} {...box(r)} fill="none" stroke={theme.wall} strokeWidth={pt(1)} strokeDasharray={`${pt(8)} ${pt(6)}`} />)}
      {layout.rooms.map(room => {
        if (room.kind === 'lobby' || room.kind === 'open-deck') return null;
        return <Rect key={room.id} {...box(room)} rx={2} fill={room.kind === 'casing' ? theme.block : theme.rooms[roomTone[room.kind] ?? 'plain']} stroke={theme.wall} strokeWidth={pt(1)} />;
      })}
      {layout.blocks.map((r, i) => <Rect key={`block${i}`} {...box(r)} fill={theme.block} />)}
      {layout.partitions.map((p, i) => <Line key={`wall${i}`} x1={planY(p.z0)} y1={1000 - planX(p.x0)} x2={planY(p.z1)} y2={1000 - planX(p.x1)} stroke={theme.wall} strokeWidth={pt(1)} strokeLinecap="round" />)}
      {level > 8 && layout.cabins.map((r, i) => <Rect key={`plain${i}`} {...box(r)} rx={1} fill={theme.cabin} stroke={theme.cabinEdge} strokeWidth={pt(.7)} />)}
      {deckCabins.map(cabin => {
        const target = cabin.id === targetCabin; const own = mine.has(cabin.id);
        const w = cabin.height - .6; const h = cabin.width - .6;
        const x = cabin.y + .3; const y = 1000 - cabin.x - cabin.width + .3;
        return <G key={cabin.id} onPress={press(() => handlers.current.onCabin(cabin.id))} accessibilityLabel={`Cabine ${cabin.id}`}>
          <Rect x={x} y={y} width={w} height={h} rx={1.6} fill={target || own ? '#FFED00' : theme.cabin} stroke={target || own ? '#252B6A' : theme.cabinEdge} strokeWidth={pt(target ? 2.5 : own ? 1.5 : .7)} />
          {(target || own || Math.min(w, h) * detail >= 22) && <SvgText x={x + w / 2} y={y + h / 2 + pt(3)} fontSize={pt(target || own ? 10 : 9)} fontWeight={target || own ? '800' : '500'} textAnchor="middle" fill={target || own ? '#252B6A' : theme.text}>{cabin.id}</SvgText>}
        </G>;
      })}
      {layout.cages.map(cage => {
        const r = box(cage); const cx = r.x + r.width / 2; const cy = r.y + r.height / 2;
        const size = Math.min(pt(9), Math.min(r.width, r.height) / 2);
        return <G key={cage.id} accessibilityLabel={cage.label}>
          <Rect {...r} rx={1.5} fill={cage.kind === 'lift' ? '#2F6FB5' : '#E8962E'} stroke={theme.halo} strokeWidth={pt(1)} />
          <Path d={cage.kind === 'lift'
            ? `M ${cx - size * .5} ${cy - size * .15} L ${cx} ${cy - size * .75} L ${cx + size * .5} ${cy - size * .15} M ${cx - size * .5} ${cy + size * .15} L ${cx} ${cy + size * .75} L ${cx + size * .5} ${cy + size * .15}`
            : `M ${cx - size * .7} ${cy + size * .6} h ${size * .45} v ${-size * .4} h ${size * .45} v ${-size * .4} h ${size * .45}`}
            fill="none" stroke="#FFFFFF" strokeWidth={Math.min(pt(1.6), size * .25)} strokeLinecap="round" strokeLinejoin="round" />
        </G>;
      })}
      {/* Nom des salles sans repère, quand il y tient. */}
      {layout.rooms.map(room => {
        const name = room.label ?? roomNames[room.kind]; if (!name || room.kind === 'casing' || room.kind === 'lobby') return null;
        const r = box(room); const cx = r.x + r.width / 2; const cy = r.y + r.height / 2;
        if (r.width * detail < name.length * 6 + 8 || r.height * detail < 28 || places.some(poi => poi.y >= r.x && poi.y <= r.x + r.width && 1000 - poi.x >= r.y && 1000 - poi.x <= r.y + r.height)) return null;
        return label(`room-${room.id}`, cx, cy + pt(4), name, 11, theme.text);
      })}
      {guide.route.length > 1 && <>
        <Polyline points={guide.route.map(p => `${p.y},${1000 - p.x}`).join(' ')} fill="none" stroke="#FFFFFF" strokeWidth={pt(8)} strokeLinecap="round" strokeLinejoin="round" />
        <Polyline points={guide.route.map(p => `${p.y},${1000 - p.x}`).join(' ')} fill="none" stroke="#0A74DA" strokeWidth={pt(4.5)} strokeLinecap="round" strokeLinejoin="round" />
      </>}
      {places.map(poi => {
        const x = poi.y; const y = 1000 - poi.x; const radius = pt(poi.category === 'exit' ? 9 : 12);
        return <G key={poi.id} onPress={press(() => handlers.current.onPoi(poi.id))} accessibilityRole="button" accessibilityLabel={poi.label}>
          <Circle cx={x} cy={y} r={pt(20)} fill="transparent" />
          <Circle cx={x} cy={y} r={radius} fill={poiColor(poi.category)} stroke="#FFFFFF" strokeWidth={pt(2)} />
          <G transform={`translate(${x} ${y}) scale(${radius / 10})`} pointerEvents="none"><Path d={glyphs[poi.category] ?? glyphs.services!} fill="none" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" /></G>
          {named.has(poi.id) && label(`name-${poi.id}`, x, y + radius + pt(11), poi.shortLabel, 11, theme.text, '800')}
        </G>;
      })}
      {label('bow', (bounds.x0 + bounds.x1) / 2, bounds.y0 + 14, 'AVANT', 11, theme.text, '800')}
      {label('stern', (bounds.x0 + bounds.x1) / 2, bounds.y1 - 6, 'ARRIÈRE', 11, theme.text, '800')}
      {guide.target && <G transform={`translate(${guide.target.y} ${1000 - guide.target.x}) scale(${pt(1.5)})`} pointerEvents="none">
        <Path d="M 0 0 C -6 -8 -7 -11 -7 -14 A 7 7 0 1 1 7 -14 C 7 -11 6 -8 0 0 Z" fill="#FFED00" stroke="#252B6A" strokeWidth={1.4} />
        <Circle cy={-14} r={2.6} fill="#252B6A" />
      </G>}
      {guide.here && <G pointerEvents="none">
        <Circle cx={guide.here.y} cy={1000 - guide.here.x} r={pt(20)} fill="#0A74DA" opacity={.2} />
        <Circle cx={guide.here.y} cy={1000 - guide.here.x} r={pt(8)} fill="#0A74DA" stroke="#FFFFFF" strokeWidth={pt(3)} />
      </G>}
    </>;
  }, [layout, deck, detail, theme, guide, myCabins, targetCabin, bounds]);

  return <View ref={root} collapsable={false} onLayout={() => root.current?.measureInWindow((x, y) => { origin.current = { x, y }; })}
    style={[StyleSheet.absoluteFill, { backgroundColor: colors.background }]} {...responder.panHandlers}>
    <Svg width={width} height={height} accessibilityLabel={`Plan du pont ${deck}. Le trajet est aussi disponible sous forme d’étapes.`}>
      <G transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>{content}</G>
    </Svg>
    <View style={{ position: 'absolute', right: 16, top: top + 8, gap: 8 }}>
      <RoundButton icon="plus" label="Agrandir le plan" disabled={view.scale >= range.max - .001} onPress={() => show(zoomPlanView(view, 1.4, bounds, viewport))} />
      <RoundButton icon="minus" label="Réduire le plan" disabled={view.scale <= range.min + .001} onPress={() => show(zoomPlanView(view, 1 / 1.4, bounds, viewport))} />
      <RoundButton icon="reset" label="Voir tout le pont" onPress={() => show(zoomPlanView(view, range.min / view.scale, bounds, viewport))} />
    </View>
  </View>;
}

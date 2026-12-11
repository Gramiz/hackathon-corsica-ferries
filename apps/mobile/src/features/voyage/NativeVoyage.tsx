// Traversée sur la carte iPhone : la caméra part du navire puis recule jusqu'à montrer le
// continent et la Corse. La position est calculée à partir des horaires du billet (pas de GPS).
import React, { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import { LayoutAnimation, PanResponder, Pressable, StyleSheet, Text, View, useColorScheme, type GestureResponderEvent, type StyleProp, type ViewStyle } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import * as THREE from 'three';
import type { Sailing } from '@corsica/shared';
import { Icon } from '../../components/Icon';
import { useColors } from '../../theme';
import { Canvas, useFrame, useThree } from '../reservation/boat/fiber';
import { isLiveryReady, onLiveryLoaded } from '../reservation/boat/livery-textures';
import { crossingTimes, routeLength, routeOf, untilLabel, type LonLat } from './voyage-route';
import { px, pz, VoyageWorld } from './voyage-world';

type CameraMode = 'overview' | 'follow';
type MapPose = { zoom: number; x: number; z: number };
const replayMs = 9000;
const flightMs = 1700;
/** Hauteur de la barre fermée : la carte reste cadrée au-dessus d'elle, ouverte ou non. */
const barHeight = 72;
const fov = 38;
const halfTan = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
const tilt = THREE.MathUtils.degToRad(62);
const clock = (ms: number) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const clamp = THREE.MathUtils.clamp;

interface Props {
  sailing: Sailing;
  /** false : la caméra reste (ou revient) sur le navire ; true : elle recule jusqu'à la carte. */
  open: boolean;
  top: number; bottom: number; reduceMotion: boolean;
  /** La première image est prête : l'écran peut apparaître. */
  onReady: () => void;
  /** La caméra est revenue sur le navire après `open` repassé à false. */
  onClosed: () => void;
  /** Bouton retour : il appartient à cette vue pour monter avec la feuille. */
  onBack: () => void;
}

export default function NativeVoyage({ sailing, open, top, bottom, reduceMotion, onReady, onClosed, onBack }: Props) {
  const c = useColors();
  const route = useMemo(() => routeOf(sailing), [sailing.departure, sailing.arrival]);
  const miles = useMemo(() => routeLength(route.points), [route]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  const times = crossingTimes(sailing, now);

  // Position affichée : l'avancement réel, sauf pendant une simulation (lecture ou curseur).
  const [manual, setManual] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<CameraMode>('overview');
  const [expanded, setExpanded] = useState(false);
  const shown = manual ?? times.progress;
  const progress = useRef(shown); progress.current = shown;
  const redraw = useRef<(() => void) | null>(null);
  const map = useRef<MapPose>({ zoom: 1, x: 0, z: 0 });
  useEffect(() => { redraw.current?.(); }, [shown, mode, open]);
  useEffect(() => { setManual(null); setPlaying(false); map.current = { zoom: 1, x: 0, z: 0 }; }, [sailing.id]);
  useEffect(() => {
    if (!playing) return;
    if (reduceMotion) { setManual(1); setPlaying(false); return; }
    const from = manual !== null && manual < 1 ? manual : 0;
    const started = Date.now() - from * replayMs;
    let frame = requestAnimationFrame(function step() {
      const value = Math.min(1, (Date.now() - started) / replayMs);
      setManual(value);
      if (value < 1) frame = requestAnimationFrame(step); else setPlaying(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // La vue reste montée après le retour : la prochaine ouverture repart de l'état initial,
  // une fois la caméra revenue sur le navire (sinon il sauterait pendant le vol).
  const reset = () => { setPlaying(false); setManual(null); setMode('overview'); setExpanded(false); map.current = { zoom: 1, x: 0, z: 0 }; onClosed(); };

  // Un doigt déplace la carte, deux doigts zooment autour du point pincé.
  const size = useRef({ width: 390, height: 844 });
  // Distance de la caméra (tenue à jour par la scène) et doigts posés : la carte suit alors sans amorti.
  const gesture = useRef({ distance: 100, active: false });
  const responder = useMemo(() => {
    let start = { signature: '', x: 0, y: 0, distance: 0, camera: 100, pose: map.current };
    const sample = (event: GestureResponderEvent) => {
      const [a, b] = [...event.nativeEvent.touches].sort((first, second) => Number(first.identifier) - Number(second.identifier));
      return {
        signature: `${a?.identifier}:${b?.identifier}`,
        x: a ? b ? (a.pageX + b.pageX) / 2 : a.pageX : 0,
        y: a ? b ? (a.pageY + b.pageY) / 2 : a.pageY : 0,
        distance: a && b ? Math.hypot(b.pageX - a.pageX, b.pageY - a.pageY) : 0,
      };
    };
    const rebase = (event: GestureResponderEvent) => { start = { ...sample(event), camera: gesture.current.distance, pose: { ...map.current } }; };
    const finish = () => { gesture.current.active = false; };
    return PanResponder.create({
      // En capture : sinon la surface 3D prend les doigts avant la carte.
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: event => { gesture.current.active = true; rebase(event); },
      onPanResponderStart: rebase,
      onPanResponderMove: event => {
        const next = sample(event);
        if (next.signature !== start.signature) { rebase(event); return; }
        const zoom = clamp(start.pose.zoom * (start.distance > 10 ? next.distance / start.distance : 1), .6, 6);
        // Unités de carte par point d'écran, avant et après le zoom.
        const before = 2 * start.camera * halfTan / size.current.height;
        const after = before * start.pose.zoom / zoom;
        const centreX = size.current.width / 2, centreY = size.current.height / 2;
        map.current = {
          zoom,
          x: clamp(start.pose.x + (start.x - centreX) * before - (next.x - centreX) * after, -25, 25),
          z: clamp(start.pose.z + ((start.y - centreY) * before - (next.y - centreY) * after) / Math.sin(tilt), -25, 25),
        };
        redraw.current?.();
      },
      onPanResponderRelease: finish, onPanResponderTerminate: finish,
    });
  }, []);

  // Un seul bouton de vue ; revenir à la vue d'ensemble recadre aussi la carte.
  const toggleMode = () => { map.current = { zoom: 1, x: 0, z: 0 }; setMode(mode === 'overview' ? 'follow' : 'overview'); };
  const zoomBy = (factor: number) => { map.current = { ...map.current, zoom: clamp(map.current.zoom * factor, .6, 6) }; redraw.current?.(); };

  // Feuille : on la tire (ou on touche la poignée) pour les détails.
  const sheet = useRef({ expanded, reduceMotion }); sheet.current = { expanded, reduceMotion };
  const expand = (value: boolean) => {
    if (value === sheet.current.expanded) return;
    if (!sheet.current.reduceMotion) LayoutAnimation.configureNext(LayoutAnimation.create(240, 'easeInEaseOut', 'opacity'));
    sheet.current.expanded = value; setExpanded(value);
  };
  const drag = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderRelease: (_, gesture) => expand(Math.abs(gesture.dy) < 6 ? !sheet.current.expanded : gesture.dy < 0),
  }), []);
  const simulating = manual !== null;
  const status = simulating ? `Simulation · vers ${clock(times.start + shown * (times.end - times.start))}`
    : times.phase === 'before' ? `À quai à ${sailing.departure} · départ ${untilLabel(times.start - now)}`
    : times.phase === 'sea' ? `En mer · arrivée prévue à ${sailing.arrivalTime}`
    : `Arrivé à ${sailing.arrival}`;
  const remaining = Math.round(miles * (1 - shown));
  const fact = (label: string, value: string) => <View style={{ flex: 1 }}>
    <Text style={{ color: c.secondary, fontSize: 11, fontWeight: '700', textTransform: 'uppercase' }}>{label}</Text>
    <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{value}</Text>
  </View>;

  return <View style={StyleSheet.absoluteFill}>
    <View style={StyleSheet.absoluteFill} onLayout={event => { size.current = event.nativeEvent.layout; }} {...responder.panHandlers}
      accessible accessibilityRole="image" accessibilityLabel={`Carte du trajet ${sailing.departure} – ${sailing.arrival}. ${status}.`}
      accessibilityActions={[{ name: 'increment', label: 'Zoomer' }, { name: 'decrement', label: 'Dézoomer' }]}
      onAccessibilityAction={event => zoomBy(event.nativeEvent.actionName === 'increment' ? 1.4 : 1 / 1.4)}>
      <Canvas camera={{ fov, near: .1, far: 600, position: [0, 40, 30] }} frameloop="demand" gl={{ alpha: false, powerPreference: 'high-performance' }} style={{ flex: 1 }}>
        <VoyageWorld route={route.points} from={{ name: sailing.departure, at: route.from }} to={{ name: sailing.arrival, at: route.to }}
          progress={progress} reduceMotion labelScale={1.8} />
        <Scene route={route.points} progress={progress} redraw={redraw} map={map} gesture={gesture} mode={mode} open={open} reduceMotion={reduceMotion}
          covered={{ top: top + 56, bottom: bottom + barHeight }} onReady={onReady} onClosed={reset} />
      </Canvas>
    </View>

    {open && <>
      <View pointerEvents="none" style={[styles.status, { top: top + 8 }]}>
        <Glass style={styles.pill}>
          <Text accessibilityLiveRegion="polite" numberOfLines={2} style={{ color: c.ink, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>{status}</Text>
        </Glass>
      </View>
      <View style={[styles.view, { top: top + 64 }]}>
        <GlassButton label={mode === 'overview' ? 'Suivre le navire' : 'Vue d’ensemble'} onPress={toggleMode}>
          <Icon name={mode === 'overview' ? 'ferry' : 'reset'} color={c.ink} size={26} />
        </GlassButton>
      </View>
      {/* Fermée, la barre laisse la place au retour sur sa droite ; ouverte, le retour passe au-dessus. */}
      <View pointerEvents="box-none" style={[styles.dock, { bottom }, expanded ? styles.dockOpen : styles.dockClosed]}>
        <View style={expanded ? styles.backAbove : styles.backBeside}>
          <GlassButton label="Revenir à la carte du navire" onPress={onBack}><Icon name="back" color={c.ink} size={28} /></GlassButton>
        </View>
        <Glass style={[styles.sheet, expanded ? styles.sheetOpen : styles.sheetClosed]}>
          <View {...drag.panHandlers} style={[styles.grabArea, !expanded && styles.grabClosed]} hitSlop={{ top: 12, bottom: 4 }} accessible accessibilityRole="button" accessibilityState={{ expanded }}
            accessibilityLabel={expanded ? 'Masquer les détails du trajet' : 'Afficher les détails du trajet'}
            accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => expand(!expanded)}>
            <View style={[styles.grabber, { backgroundColor: c.secondary }]} />
          </View>
          <View style={styles.row}>
            <Pressable accessibilityRole="button" accessibilityLabel={playing ? 'Mettre en pause' : 'Voir la traversée'}
              onPress={() => { if (playing) setPlaying(false); else { if (manual !== null && manual >= 1) setManual(0); setPlaying(true); } }}
              style={({ pressed }) => [styles.play, { backgroundColor: c.accent, opacity: pressed ? .65 : 1 }]}>
              <Icon name={playing ? 'pause' : 'play'} color={c.onAccent} size={18} />
            </Pressable>
            <Slider value={shown} label={`${Math.round(shown * 100)} % du trajet`} onChange={value => { setPlaying(false); setManual(value); }} />
          </View>
          {expanded && <View style={styles.details}>
            <View>
              <Text style={{ color: c.ink, fontSize: 17, fontWeight: '700' }}>{sailing.departure} → {sailing.arrival}</Text>
              <Text style={{ color: c.secondary, fontSize: 13 }}>Position calculée sur l’horaire</Text>
            </View>
            <View style={styles.row}>
              {fact('Arrivée', sailing.arrivalTime)}
              {fact('Restant', `${remaining} milles`)}
              {fact('Distance', `${Math.round(miles)} milles`)}
            </View>
            {simulating && <Pressable accessibilityRole="button" onPress={() => { setPlaying(false); setManual(null); }} style={[styles.link, { borderColor: c.line }]}>
              <Text style={{ color: c.ink, fontSize: 15, fontWeight: '600' }}>Revenir à la position réelle</Text>
            </Pressable>}
          </View>}
        </Glass>
      </View>
    </>}
  </View>;
}

/** Matière des commandes flottantes : Liquid Glass d'iOS, ou la surface de l'app à défaut. */
function Glass({ style, children }: { style: StyleProp<ViewStyle>; children: React.ReactNode }) {
  const c = useColors(); const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  // Le verre suit le thème de l'app, pas le fond : sinon il s'assombrit sur la mer et les icônes se perdent.
  return isLiquidGlassAvailable()
    ? <GlassView glassEffectStyle="regular" colorScheme={scheme} tintColor={scheme === 'light' ? 'rgba(255,255,255,0.6)' : undefined} style={style}>{children}</GlassView>
    : <View style={[style, { backgroundColor: c.surface, opacity: .96 }]}>{children}</View>;
}
function GlassButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? .65 : 1 })}>
    <Glass style={styles.round}>{children}</Glass>
  </Pressable>;
}

function Slider({ value, label, onChange }: { value: number; label: string; onChange: (value: number) => void }) {
  const c = useColors();
  const track = useRef<React.ElementRef<typeof View>>(null);
  const bounds = useRef({ x: 0, width: 1 });
  const change = useRef(onChange); change.current = onChange;
  const responder = useMemo(() => {
    const set = (event: GestureResponderEvent) => change.current(clamp((event.nativeEvent.pageX - bounds.current.x) / bounds.current.width, 0, 1));
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: set, onPanResponderMove: set,
    });
  }, []);
  return <View ref={track} collapsable={false} style={styles.slider} {...responder.panHandlers}
    onLayout={() => track.current?.measureInWindow((x, _y, width) => { bounds.current = { x, width: Math.max(1, width) }; })}
    accessible accessibilityRole="adjustable" accessibilityLabel="Position du navire sur le trajet" accessibilityValue={{ text: label }}
    accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
    onAccessibilityAction={event => onChange(clamp(value + (event.nativeEvent.actionName === 'increment' ? .1 : -.1), 0, 1))}>
    <View pointerEvents="none" style={[styles.rail, { backgroundColor: c.line }]}><View style={{ width: `${value * 100}%`, height: '100%', backgroundColor: c.primary }} /></View>
    <View pointerEvents="none" style={[styles.thumb, { left: `${value * 100}%`, backgroundColor: c.accent, borderColor: c.primary }]} />
  </View>;
}

/** Caméra : part du navire, recule jusqu'à la carte (et inversement), puis suit la vue choisie. */
function Scene({ route, progress, redraw, map, gesture, mode, open, reduceMotion, covered, onReady, onClosed }: {
  route: LonLat[]; progress: MutableRefObject<number>; redraw: MutableRefObject<(() => void) | null>; map: MutableRefObject<MapPose>;
  gesture: MutableRefObject<{ distance: number; active: boolean }>; mode: CameraMode; open: boolean; reduceMotion: boolean; covered: { top: number; bottom: number }; onReady: () => void; onClosed: () => void;
}) {
  const { camera, size } = useThree();
  const invalidate = useThree(state => state.invalidate);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(route.map(p => new THREE.Vector3(px(p), 0, pz(p))), false, 'centripetal'), [route]);
  useEffect(() => {
    redraw.current = () => invalidate();
    const off = onLiveryLoaded(() => invalidate());
    invalidate();
    return () => { redraw.current = null; off(); };
  }, [invalidate, redraw]);
  const bounds = useMemo(() => {
    const xs = route.map(px), zs = route.map(pz);
    // Marge pour les noms des ports, plus large à droite : Bastia et les boutons de zoom.
    return { cx: (Math.min(...xs) + Math.max(...xs)) / 2 + 2.5, cz: (Math.min(...zs) + Math.max(...zs)) / 2, w: Math.max(...xs) - Math.min(...xs) + 14 };
  }, [route]);
  const frames = useRef(0); const sent = useRef(false); const closed = useRef(true);
  const flight = useRef({ open: false, from: 0, started: 0, at: 0 });
  const desired = useRef<{ focus: THREE.Vector3; offset: THREE.Vector3 } | null>(null);
  useFrame((_state, frameDelta) => {
    const aspect = size.width / Math.max(1, size.height);
    const t = clamp(progress.current, 0, 1);
    const ship = curve.getPointAt(t); const heading = curve.getTangentAt(Math.min(t, .999)).setY(0).normalize();

    // Vue visée : toute la route au nord en haut, ou poursuite derrière le navire.
    const focus = new THREE.Vector3(); const offset = new THREE.Vector3();
    if (mode === 'overview') {
      const distance = bounds.w / (2 * halfTan * aspect) / map.current.zoom;
      // La route est centrée dans la partie de l'écran que le panneau ne couvre pas.
      const shift = (covered.bottom - covered.top) / 2 / size.height * 2 * distance * halfTan / Math.sin(tilt);
      focus.set(bounds.cx + map.current.x, 0, bounds.cz + map.current.z + shift);
      offset.set(0, Math.sin(tilt), Math.cos(tilt)).multiplyScalar(distance);
    } else {
      focus.copy(ship).addScaledVector(heading, -3).add(new THREE.Vector3(map.current.x, 0, map.current.z));
      offset.copy(heading).multiplyScalar(-16).add(new THREE.Vector3(-heading.z * 4, 13, heading.x * 4)).divideScalar(map.current.zoom);
    }
    gesture.current.distance = offset.length();
    const ease = !desired.current || reduceMotion || gesture.current.active ? 1 : 1 - Math.exp(-Math.min(frameDelta, 1 / 30) * 6);
    desired.current ??= { focus: focus.clone(), offset: offset.clone() };
    desired.current.focus.lerp(focus, ease); desired.current.offset.lerp(offset, ease);
    const settling = desired.current.focus.distanceTo(focus) > .02 || desired.current.offset.distanceTo(offset) > .02;

    // Vol entre le navire vu de près (comme sur la carte des ponts) et la vue visée.
    const move = flight.current;
    if (move.open !== open) { move.open = open; move.from = move.at; move.started = Date.now(); closed.current = false; }
    const target = open ? 1 : 0;
    const share = reduceMotion || !move.started ? 1 : clamp((Date.now() - move.started) / (flightMs * Math.max(.1, Math.abs(target - move.from))), 0, 1);
    move.at = move.from + (target - move.from) * share;
    const e = move.at * move.at * (3 - 2 * move.at);
    const near = heading.clone().multiplyScalar(-Math.cos(.95) * 11).setY(Math.sin(.95) * 11);
    const look = ship.clone().lerp(desired.current.focus, e);
    const direction = near.clone().normalize().lerp(desired.current.offset.clone().normalize(), e).normalize();
    const distance = Math.exp(THREE.MathUtils.lerp(Math.log(near.length()), Math.log(desired.current.offset.length()), e));
    camera.position.copy(look).addScaledVector(direction, distance); camera.lookAt(look);
    // La profondeur du GPU du téléphone est peu précise : plans de coupe resserrés autour de la scène,
    // sinon mer, côtes et étiquettes se traversent à grande distance.
    camera.near = distance * .3; camera.far = distance * 4; camera.updateProjectionMatrix();

    if (!sent.current) {
      if (!isLiveryReady() || ++frames.current < 3) { invalidate(); return; }
      sent.current = true; requestAnimationFrame(onReady);
    }
    if (share < 1 || settling) invalidate();
    else if (!open && !closed.current) { closed.current = true; requestAnimationFrame(onClosed); }
  });
  return null;
}

const styles = StyleSheet.create({
  status: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  pill: { borderRadius: 22, overflow: 'hidden', paddingHorizontal: 18, paddingVertical: 11, maxWidth: '100%' },
  view: { position: 'absolute', right: 16 },
  round: { width: 60, height: 60, borderRadius: 30, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  dock: { position: 'absolute', left: 16, right: 16, gap: 12 },
  dockClosed: { flexDirection: 'row-reverse', alignItems: 'flex-end' },
  dockOpen: { flexDirection: 'column' },
  backBeside: {},
  backAbove: { alignSelf: 'flex-end' },
  sheet: { borderRadius: 30, overflow: 'hidden', paddingHorizontal: 12 },
  sheetClosed: { flex: 1, height: 60, justifyContent: 'center', paddingHorizontal: 11 },
  sheetOpen: { paddingBottom: 14, paddingHorizontal: 16 },
  grabArea: { height: 20, alignItems: 'center', justifyContent: 'center' },
  // Fermée, la poignée se pose en haut sans décaler la rangée.
  grabClosed: { position: 'absolute', top: 0, left: 0, right: 0, height: 11 },
  grabber: { width: 36, height: 4, borderRadius: 2, opacity: .5 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  play: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  slider: { flex: 1, height: 38, justifyContent: 'center', marginHorizontal: 11 },
  rail: { height: 6, borderRadius: 3, overflow: 'hidden' },
  thumb: { position: 'absolute', width: 22, height: 22, marginLeft: -11, borderRadius: 11, borderWidth: 3 },
  details: { gap: 12, paddingTop: 12 },
  link: { alignItems: 'center', justifyContent: 'center', minHeight: 44, borderRadius: 22, borderWidth: 1 },
});

import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { formatDate, passengerLabel, type CabinSelectionContext } from '@corsica/shared';
import { Body, Page } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useReservation } from '../../lib/reservation-context';
import { useBoat } from '../../lib/boat-context';
import { api } from '../../lib/api';
import { useColors } from '../../theme';

const defaultReservationId = 'DEMO-FAMILLE-001';
export default function IntegrationDemoScreen() {
  const c = useColors();
  const pathname = usePathname();
  const { selectionContext, selectionResult, openSelection } = useReservation();
  const { group, setDestination, setStepFree } = useBoat();
  const [reservationId] = useState(selectionContext?.reservationId ?? defaultReservationId);
  const [context, setContext] = useState<CabinSelectionContext | null>(selectionContext);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setError(''); setContext(null); setBusy(true);
    api<CabinSelectionContext>(`/selection/contexts/${reservationId}`, 'passenger', group)
      .then(next => { if (active) setContext(next); })
      .catch(issue => { if (active) setError((issue as Error).message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [reservationId, group, revision]);
  const result = selectionResult?.reservationId === reservationId && (!context || selectionResult.sailingId === context.journey.sailing.id) ? selectionResult : null;
  const plural = (count: number) => count > 1 ? 's' : '';
  return <Page withHeader={pathname !== '/'} wide>
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={[st.pageTitle, { color: c.ink }]}>Vos cabines vous attendent</Text>
      <Body muted>Votre traversée est réservée. Choisissez maintenant vos numéros de cabines.</Body>
    </View>
    <View style={st.columns}>
      <View style={st.main}>
        <FadeIn delay={80} trigger={`${reservationId}-${!!context}-${!!result}`}><View style={[st.card, { backgroundColor: c.surface }]}>
          <View style={[st.cardHead, { borderColor: c.line }]}>
            <Icon name="bed" size={40} color={c.ink} />
            <Text accessibilityRole="header" style={[st.cardTitle, { color: c.ink }]}>{result ? 'Vos numéros choisis' : 'Choisir vos emplacements'}</Text>
            <Icon name="info" size={22} color={c.ink} />
          </View>
          <View style={st.cardBody}>
            {busy && <Body muted>Chargement de votre dossier…</Body>}
            {!!error && <><Body style={{ color: c.danger }}>{error}</Body><Cta title="Recharger le dossier" onPress={() => retry(value => value + 1)} /></>}
            {context && <>
              {result
                ? <><Text style={[st.cabinNumbers, { color: c.ink }]}>Cabines {result.cabinIds.join(' · ')}</Text><Body muted>Les numéros ont été renvoyés au dossier simulé. Le système de réservation reste responsable de leur attribution définitive.</Body></>
                : <Body>Repérez vos cabines directement sur le plan du navire : {context.requiredCabinCount} cabine{plural(context.requiredCabinCount)} à choisir pour votre traversée.</Body>}
              <View style={st.ctaRow}>
                <Cta title={result ? 'Modifier mes cabines' : 'Choisir sur le bateau'} onPress={() => { openSelection(context); router.push('/cabins'); }} />
                {result && <TextLink title="Découvrir le trajet à bord" onPress={() => { setDestination(result.cabinIds[0]!); setStepFree(context.journey.search.accessible); router.push('/guidance'); }} />}
              </View>
            </>}
          </View>
        </View></FadeIn>
      </View>
      <FadeIn delay={120} trigger={`${reservationId}-${!!context}-${!!result}`} style={st.asideWrap}><View style={[st.aside, { backgroundColor: c.surface }]}>
        <Text accessibilityRole="header" style={[st.asideTitle, { color: c.ink }]}>Votre réservation</Text>
        {!context && <View style={st.asideBlock}><Body muted>{busy ? 'Chargement…' : 'Dossier indisponible'}</Body></View>}
        {context && <>
          <View style={[st.band, { backgroundColor: c.muted }]}>
            <Text style={[st.bandLabel, { color: c.secondary }]}>ALLER</Text>
            <Text style={[st.bandRoute, { color: c.ink }]}>{context.journey.sailing.departure.toUpperCase()}</Text>
            <Icon name="arrow" size={20} color={c.ink} />
            <Text style={[st.bandRoute, { color: c.ink }]}>{context.journey.sailing.arrival.toUpperCase()}</Text>
          </View>
          <View style={st.asideBlock}>
            <Body>{formatDate(context.journey.sailing.date)}</Body>
            <View style={st.split}><Text style={[st.strong, { color: c.ink }]}>Départ {context.journey.sailing.departureTime}</Text><Text style={[st.strong, { color: c.ink }]}>Arrivée {context.journey.sailing.arrivalTime}</Text></View>
            <Body muted>{context.journey.sailing.vesselName}</Body>
            <View style={[st.rule, { backgroundColor: c.line }]} />
            <View style={st.line}><Icon name="people" size={20} color={c.ink} /><Body>{passengerLabel(context.journey.search)}</Body></View>
            <View style={st.line}><Icon name="bed" size={20} color={c.ink} /><Body style={{ color: result ? c.ink : '#8A5A00' }}>{result ? `Cabine${plural(result.cabinIds.length)} ${result.cabinIds.join(' · ')}` : `${context.requiredCabinCount} cabine${plural(context.requiredCabinCount)} à choisir`}</Body></View>
            {context.journey.search.accessible && <View style={st.line}><Icon name="access" size={20} color={c.ink} /><Body>Accès adapté</Body></View>}
          </View>
          <View style={[st.band, { backgroundColor: c.muted }]}><Text style={[st.bandLabel, { color: c.secondary }]}>RÉFÉRENCE</Text><Text style={[st.strong, { color: c.ink }]}>{context.reservationId}</Text></View>
        </>}
      </View></FadeIn>
    </View>
  </Page>;
}
function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then(setReduced).catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => sub.remove();
  }, []);
  return reduced;
}
function FadeIn({ children, delay = 0, trigger, style }: { children: React.ReactNode; delay?: number; trigger?: string; style?: object }) {
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) { progress.setValue(1); return; }
    progress.setValue(0);
    const anim = Animated.timing(progress, { toValue: 1, duration: 420, delay, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web' });
    anim.start(); return () => anim.stop();
  }, [trigger, reduced]);
  return <Animated.View style={[style, { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }]}>{children}</Animated.View>;
}
function Cta({ title, onPress }: { title: string; onPress: () => void }) {
  const c = useColors(); const [hover, setHover] = useState(false);
  return <Pressable accessibilityRole="button" onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={({ pressed }) => [st.cta, { backgroundColor: hover ? '#FFF35C' : c.accent, transform: [{ translateY: hover && !pressed ? -2 : 0 }, { scale: pressed ? .98 : 1 }] }, hover && st.ctaHover]}>
    <Text style={[st.ctaText, { color: c.onAccent }]}>{title}</Text>
    <View style={{ transform: [{ translateX: hover ? 4 : 0 }] }}><Icon name="arrow" size={20} color={c.onAccent} /></View>
  </Pressable>;
}
function TextLink({ title, onPress }: { title: string; onPress: () => void }) {
  const c = useColors(); const [hover, setHover] = useState(false);
  return <Pressable accessibilityRole="link" onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={st.link}>
    <Text style={[st.linkText, { color: c.ink, textDecorationLine: hover ? 'none' : 'underline' }]}>{title}</Text>
    <View style={{ transform: [{ translateX: hover ? 3 : 0 }] }}><Icon name="chevron" size={16} color={c.ink} /></View>
  </Pressable>;
}
const st = StyleSheet.create({
  pageTitle: { fontSize: 32, fontWeight: '800', textTransform: 'uppercase', letterSpacing: -0.3 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' },
  main: { flexGrow: 2, flexBasis: 520, gap: 20 },
  card: { borderRadius: 12, shadowColor: '#252B6A', shadowOpacity: .08, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: 22, paddingVertical: 20, borderBottomWidth: 1 },
  cardTitle: { fontSize: 28, fontWeight: '700', flexShrink: 1 },
  cardBody: { padding: 22, gap: 16 },
  cabinNumbers: { fontSize: 26, fontWeight: '700' },
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
  cta: { minHeight: 56, paddingHorizontal: 26, borderRadius: 12, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#252B6A', shadowOpacity: .10, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  ctaHover: { shadowOpacity: .22, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  ctaText: { fontSize: 17, fontWeight: '700' },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  linkText: { fontSize: 16, fontWeight: '600' },
  asideWrap: { flexGrow: 1, flexBasis: 320, maxWidth: 460 },
  aside: { borderRadius: 12, overflow: 'hidden', shadowColor: '#252B6A', shadowOpacity: .08, shadowRadius: 10, shadowOffset: { width: 0, height: 2 } },
  asideTitle: { fontSize: 26, fontWeight: '400', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 18 },
  asideBlock: { paddingHorizontal: 20, paddingVertical: 18, gap: 10 },
  band: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingHorizontal: 20, paddingVertical: 12 },
  bandLabel: { fontSize: 15, letterSpacing: .6 },
  bandRoute: { fontSize: 17, fontWeight: '800' },
  split: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' },
  strong: { fontSize: 16, fontWeight: '700' },
  rule: { height: 1, marginVertical: 6 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

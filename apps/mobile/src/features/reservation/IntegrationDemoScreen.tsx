import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams, usePathname } from 'expo-router';
import { formatDate, passengerLabel, vehicleLabels, type CabinSelectionContext } from '@corsica/shared';
import { Body, Page } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import { useReservation } from '../../lib/reservation-context';
import { useBoat } from '../../lib/boat-context';
import { useAccount } from '../../lib/account-context';
import { useParkedCar } from '../../lib/parked-car';
import { api } from '../../lib/api';
import { useColors } from '../../theme';

// Dossier ouvert par défaut. Pour une démo, ?dossier=DEMO-PMR-001 ou ?dossier=DEMO-DUO-001 ouvre un autre dossier.
const defaultReservationId = 'DEMO-FAMILLE-001';
const plural = (count: number) => count > 1 ? 's' : '';

/** Accueil du passager connecté : sa traversée, sa cabine, son accessibilité et sa voiture. */
export default function IntegrationDemoScreen() {
  const c = useColors();
  const pathname = usePathname();
  const params = useLocalSearchParams<{ dossier?: string }>();
  const { account } = useAccount();
  const { selectionContext, selectionResult, openSelection } = useReservation();
  const { state, group, setDestination, stepFree, setStepFree } = useBoat();
  const parked = useParkedCar();
  const [reservationId] = useState(typeof params.dossier === 'string' ? params.dossier : selectionContext?.reservationId ?? defaultReservationId);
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
  const accessible = !!context?.journey.search.accessible;
  // Un dossier PMR active d'office les trajets sans escalier.
  useEffect(() => { if (accessible) setStepFree(true); }, [accessible]);
  const result = selectionResult?.reservationId === reservationId && (!context || selectionResult.sailingId === context.journey.sailing.id) ? selectionResult : null;
  const chosen = result ? result.cabinIds.map(id => state?.cabins.find(cabin => cabin.id === id) ?? { id, deck: undefined, capacity: undefined, accessible: false }) : [];
  const pmr = accessible || stepFree;
  const firstName = account?.name.split(' ')[0];
  const hasVehicle = !!context && context.journey.search.vehicle !== 'none';
  const takeCabin = () => { if (context) { openSelection(context); router.push('/cabins'); } };
  const guideToCabin = () => { if (!result || !context) return; setDestination(result.cabinIds[0]!); setStepFree(pmr); router.push('/guidance'); };
  const step = result ? 2 : 0;

  return <Page withHeader={pathname !== '/'} wide>
    <FadeIn>
      <View style={{ gap: 6 }}>
        <Text style={[st.hello, { color: c.secondary }]}>Bonjour{firstName ? ` ${firstName}` : ''},</Text>
        <Text accessibilityRole="header" style={[st.pageTitle, { color: c.ink }]}>{result ? 'Vos cabines sont prêtes' : 'Prenez votre cabine'}</Text>
      </View>
    </FadeIn>

    <FadeIn delay={40}>
      <View accessibilityRole="progressbar" accessibilityLabel={`Étape ${step + 1} sur 3`} style={st.steps}>
        {['Prendre ma cabine', 'Validation', 'À bord'].map((label, index) => {
          const done = index < step; const on = index === step;
          return <View key={label} style={st.step}>
            <View style={[st.stepDot, { backgroundColor: done ? c.ink : on ? c.accent : c.surface, borderColor: done || on ? c.ink : c.line }]}>
              {done ? <Icon name="check" size={15} color="#FFFFFF" /> : <Text style={[st.stepNumber, { color: c.ink }]}>{index + 1}</Text>}
            </View>
            <Text style={[st.stepLabel, { color: on || done ? c.ink : c.secondary, fontWeight: on ? '700' : '500' }]}>{label}</Text>
            {index < 2 && <View style={[st.stepBar, { backgroundColor: done ? c.ink : c.line }]} />}
          </View>;
        })}
      </View>
    </FadeIn>

    <View style={st.columns}>
      <View style={st.main}>
        <FadeIn delay={80} trigger={`${!!context}-${!!result}`}>
          <View style={[st.card, st.hero, { backgroundColor: c.surface }]}>
            {busy && <Body muted>Chargement de votre réservation…</Body>}
            {!!error && <><Body style={{ color: c.danger }}>{error}</Body><Cta title="Réessayer" onPress={() => retry(value => value + 1)} /></>}
            {context && !result && <>
              <View style={[st.heroIcon, { backgroundColor: c.accent }]}><Icon name="bed" size={34} color={c.onAccent} /></View>
              <Text style={[st.heroTitle, { color: c.ink }]}>{context.requiredCabinCount} cabine{plural(context.requiredCabinCount)} à choisir</Text>
              <Body muted>Explorez le navire en 3D et choisissez où vous dormirez. Vos cabines sont déjà comprises dans votre réservation : aucun paiement supplémentaire.</Body>
              {pmr && <Badge icon="access" text="Les cabines adaptées PMR seront mises en avant" />}
              <Cta title="Prendre ma cabine" onPress={takeCabin} />
            </>}
            {context && result && <>
              <View style={[st.heroIcon, { backgroundColor: c.ink }]}><Icon name="check" size={34} color="#FFFFFF" /></View>
              <Text style={[st.heroTitle, { color: c.ink }]}>Cabine{plural(chosen.length)} {result.cabinIds.join(' · ')}</Text>
              <View style={st.chips}>
                {chosen.map(cabin => <View key={cabin.id} style={[st.chip, { borderColor: c.line }]}>
                  <Icon name="bed" size={18} color={c.ink} />
                  <Text style={[st.chipText, { color: c.ink }]}>{cabin.id}{cabin.deck ? ` · pont ${cabin.deck}` : ''}{cabin.capacity ? ` · ${cabin.capacity} couchages` : ''}</Text>
                  {cabin.accessible && <Icon name="access" size={18} color={c.ink} />}
                </View>)}
              </View>
              <View style={st.ctaRow}>
                <Cta title="Me guider jusqu’à ma cabine" onPress={guideToCabin} />
                <TextLink title="Modifier mes cabines" onPress={takeCabin} />
              </View>
            </>}
          </View>
        </FadeIn>

        <FadeIn delay={160}>
          <View style={[st.card, st.block, { backgroundColor: c.surface, borderColor: pmr ? c.ink : 'transparent' }]}>
            <View style={st.blockHead}>
              <View style={[st.roundIcon, { backgroundColor: pmr ? c.ink : c.muted }]}><Icon name="access" size={24} color={pmr ? '#FFFFFF' : c.ink} /></View>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={[st.blockTitle, { color: c.ink }]}>Accessibilité PMR</Text>
                <Text style={[st.blockHint, { color: c.secondary }]}>{accessible ? 'Indiquée dans votre réservation' : 'Personne à mobilité réduite'}</Text>
              </View>
              {!accessible && <Switch accessibilityLabel="J’ai besoin d’un accès adapté" value={stepFree} onValueChange={setStepFree} />}
            </View>
            {pmr
              ? <View style={{ gap: 10 }}>
                  <Line icon="bed" text="Cabines adaptées proposées en premier sur le plan 3D" />
                  <Line icon="layers" text="Trajets à bord sans escalier, par les ascenseurs" />
                  <Line icon="info" text="Assistance à l’embarquement : présentez-vous à la réception, pont 6" />
                </View>
              : <Body muted>Activez cette option pour voir les cabines adaptées en priorité et obtenir des trajets sans escalier.</Body>}
          </View>
        </FadeIn>
      </View>

      <View style={st.aside}>
        <FadeIn delay={120} trigger={`${!!context}`}>
          <View style={[st.card, { backgroundColor: c.surface, overflow: 'hidden' }]}>
            {!context && <View style={st.block}><Body muted>{busy ? 'Chargement…' : 'Réservation indisponible'}</Body></View>}
            {context && <>
              <View style={[st.band, { backgroundColor: c.ink }]}>
                <Text style={st.bandRoute}>{context.journey.sailing.departure}</Text>
                <Icon name="arrow" size={20} color="#FFED00" />
                <Text style={st.bandRoute}>{context.journey.sailing.arrival}</Text>
              </View>
              <View style={st.block}>
                <Body>{formatDate(context.journey.sailing.date)}</Body>
                <View style={st.split}>
                  <View><Text style={[st.small, { color: c.secondary }]}>Départ</Text><Text style={[st.time, { color: c.ink }]}>{context.journey.sailing.departureTime}</Text></View>
                  <Icon name="ferry" size={24} color={c.secondary} />
                  <View style={{ alignItems: 'flex-end' }}><Text style={[st.small, { color: c.secondary }]}>Arrivée</Text><Text style={[st.time, { color: c.ink }]}>{context.journey.sailing.arrivalTime}</Text></View>
                </View>
                <View style={[st.rule, { backgroundColor: c.line }]} />
                <Line icon="ferry" text={context.journey.sailing.vesselName} />
                <Line icon="people" text={passengerLabel(context.journey.search)} />
                {hasVehicle && <Line icon="car" text={vehicleLabels[context.journey.search.vehicle]} />}
                {accessible && <Line icon="access" text="Accès adapté" />}
                <Text style={[st.small, { color: c.secondary }]}>Réf. {context.reservationId}</Text>
              </View>
            </>}
          </View>
        </FadeIn>

        {hasVehicle && <FadeIn delay={200}>
          <View style={[st.card, st.block, { backgroundColor: c.surface }]}>
            <View style={st.blockHead}>
              <View style={[st.roundIcon, { backgroundColor: c.muted }]}><Icon name="car" size={24} color={c.ink} /></View>
              <View style={{ flex: 1 }}>
                <Text accessibilityRole="header" style={[st.blockTitle, { color: c.ink }]}>Ma voiture</Text>
                <Text style={[st.blockHint, { color: c.secondary }]}>{parked.car ? 'Emplacement enregistré' : 'Au garage, scannez le QR code le plus proche'}</Text>
              </View>
            </View>
            {parked.car
              ? <>
                  <View style={[st.spot, { backgroundColor: c.muted }]}>
                    <Text style={[st.spotDeck, { color: c.ink }]}>Pont {parked.car.deck}</Text>
                    <View style={{ flex: 1 }}><Text style={[st.chipText, { color: c.ink }]}>{parked.car.spot}</Text><Text style={[st.small, { color: c.secondary }]}>{parked.car.zone}</Text></View>
                  </View>
                  <Text accessibilityLiveRegion="polite" style={[st.small, { color: c.secondary }]}>Enregistré à {new Date(parked.car.savedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} · disponible hors ligne</Text>
                  <View style={st.ctaRow}><TextLink title="Scanner à nouveau" onPress={parked.scan} /><TextLink title="Effacer" onPress={parked.clear} /></View>
                </>
              : <SecondaryButton icon="qr" title={parked.scanning ? 'Lecture du QR code…' : 'Scanner le QR code'} busy={parked.scanning} onPress={parked.scan} />}
          </View>
        </FadeIn>}
      </View>
    </View>
  </Page>;
}

function Line({ icon, text }: { icon: IconName; text: string }) {
  const c = useColors();
  return <View style={st.line}><Icon name={icon} size={20} color={c.ink} /><Body style={{ flex: 1 }}>{text}</Body></View>;
}
function Badge({ icon, text }: { icon: IconName; text: string }) {
  const c = useColors();
  return <View style={[st.badge, { backgroundColor: c.muted }]}><Icon name={icon} size={18} color={c.ink} /><Text style={[st.badgeText, { color: c.ink }]}>{text}</Text></View>;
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
export function Cta({ title, onPress }: { title: string; onPress: () => void }) {
  const c = useColors(); const [hover, setHover] = useState(false);
  return <Pressable accessibilityRole="button" onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={({ pressed }) => [st.cta, { backgroundColor: hover ? '#FFF35C' : c.accent, transform: [{ translateY: hover && !pressed ? -2 : 0 }, { scale: pressed ? .98 : 1 }] }, hover && st.ctaHover]}>
    <Text style={[st.ctaText, { color: c.onAccent }]}>{title}</Text>
    <View style={{ transform: [{ translateX: hover ? 4 : 0 }] }}><Icon name="arrow" size={20} color={c.onAccent} /></View>
  </Pressable>;
}
function SecondaryButton({ icon, title, busy, onPress }: { icon: IconName; title: string; busy?: boolean; onPress: () => void }) {
  const c = useColors(); const [hover, setHover] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy} onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={({ pressed }) => [st.secondary, { borderColor: c.ink, backgroundColor: hover ? c.muted : c.surface, transform: [{ scale: pressed ? .98 : 1 }], opacity: busy ? .7 : 1 }]}>
    <Icon name={icon} size={22} color={c.ink} /><Text style={[st.secondaryText, { color: c.ink }]}>{title}</Text>
  </Pressable>;
}
export function TextLink({ title, onPress }: { title: string; onPress: () => void }) {
  const c = useColors(); const [hover, setHover] = useState(false);
  return <Pressable accessibilityRole="link" onPress={onPress} onHoverIn={() => setHover(true)} onHoverOut={() => setHover(false)} style={st.link}>
    <Text style={[st.linkText, { color: c.ink, textDecorationLine: hover ? 'none' : 'underline' }]}>{title}</Text>
    <View style={{ transform: [{ translateX: hover ? 3 : 0 }] }}><Icon name="chevron" size={16} color={c.ink} /></View>
  </Pressable>;
}
const shadow = { shadowColor: '#252B6A', shadowOpacity: .08, shadowRadius: 12, shadowOffset: { width: 0, height: 3 } };
const st = StyleSheet.create({
  hello: { fontSize: 18, fontWeight: '500' },
  pageTitle: { fontSize: 36, fontWeight: '800', letterSpacing: -0.8 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', rowGap: 10 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepDot: { width: 30, height: 30, borderRadius: 15, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  stepNumber: { fontSize: 14, fontWeight: '700' },
  stepLabel: { fontSize: 15 },
  stepBar: { width: 48, height: 2, borderRadius: 1, marginHorizontal: 6 },
  columns: { flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' },
  main: { flexGrow: 2, flexBasis: 520, gap: 20 },
  aside: { flexGrow: 1, flexBasis: 320, maxWidth: 460, gap: 20 },
  card: { borderRadius: 18, ...shadow },
  hero: { padding: 28, gap: 16 },
  heroIcon: { width: 64, height: 64, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  heroTitle: { fontSize: 30, fontWeight: '800', letterSpacing: -0.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, minHeight: 44 },
  chipText: { fontSize: 16, fontWeight: '600' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  badgeText: { fontSize: 14, fontWeight: '600' },
  block: { padding: 22, gap: 14, borderWidth: 2, borderColor: 'transparent' },
  blockHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  roundIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  blockTitle: { fontSize: 20, fontWeight: '700' },
  blockHint: { fontSize: 14, marginTop: 2 },
  ctaRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
  cta: { minHeight: 58, alignSelf: 'flex-start', paddingHorizontal: 28, borderRadius: 14, flexDirection: 'row', gap: 12, alignItems: 'center', justifyContent: 'center', shadowColor: '#252B6A', shadowOpacity: .10, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  ctaHover: { shadowOpacity: .22, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } },
  ctaText: { fontSize: 18, fontWeight: '700' },
  secondary: { minHeight: 54, borderWidth: 1.5, borderRadius: 14, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  secondaryText: { fontSize: 16, fontWeight: '700' },
  link: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' },
  linkText: { fontSize: 16, fontWeight: '600' },
  band: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, paddingHorizontal: 22, paddingVertical: 18 },
  bandRoute: { color: '#FFFFFF', fontSize: 22, fontWeight: '800' },
  split: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  small: { fontSize: 13 },
  time: { fontSize: 24, fontWeight: '800' },
  spot: { flexDirection: 'row', alignItems: 'center', gap: 16, borderRadius: 14, padding: 16 },
  spotDeck: { fontSize: 22, fontWeight: '800' },
  rule: { height: 1, marginVertical: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

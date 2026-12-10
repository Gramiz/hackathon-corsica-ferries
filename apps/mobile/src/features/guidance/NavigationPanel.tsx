import React from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Switch, Text, View, type LayoutChangeEvent } from 'react-native';
import { router } from 'expo-router';
import { deckLabel, formatDuration } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import { RoundButton } from '../reservation/components';

export const openMapOptions = (mode: string, id?: string) => router.push({ pathname: '/map-options', params: { mode, ...(id ? { id } : {}) } });

export function RouteDetails() {
  const map = useNativeMap(); const c = useColors(); const trip = useTrip();
  return <>
    <View style={s.row}><View style={{ flex: 1 }}><Body>Sans escalier</Body><Body muted>Utiliser les ascenseurs</Body></View><Switch accessibilityLabel="Trajet sans escalier" value={map.stepFree} onValueChange={map.setStepFree} /></View>
    {trip.error && <Body muted>Connexion à actualiser. La disponibilité des ascenseurs peut avoir changé.</Body>}
    {map.blocked.length > 0 && <Body muted>Un ascenseur est indisponible. Le calcul en tient compte.</Body>}
    {map.computing && <View style={s.row}><ActivityIndicator color={c.primary} /><Body>Calcul de votre trajet…</Body></View>}
    {map.samePlace && <Body>Le départ et l’arrivée correspondent au même lieu.</Body>}
    {!!map.routeError && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{map.routeError}</Text>}
    {map.from && map.target && !map.route && !map.computing && !map.samePlace && !map.routeError && <Body muted>{map.stepFree ? 'Aucun trajet sans escalier. Choisissez un autre départ ou demandez de l’aide à l’accueil.' : 'Aucun trajet trouvé depuis ce départ. Choisissez un autre repère.'}</Body>}
    {map.route && <>
      <Text accessibilityRole="header" style={[s.heading, { color: c.ink }]}>{map.tracker.status === 'arrived' ? 'Vous êtes arrivé' : `${map.route.metres} m · ${formatDuration(map.route.seconds)}`}</Text>
      {map.route.steps.map((step, index) => <View key={index} style={{ gap: 6, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: index === map.tracker.step ? '700' : '500' }}>{index + 1}. {step.title}{index < map.tracker.step ? ' · terminée' : ''}{index === map.tracker.step && map.tracker.status !== 'arrived' ? ' · en cours' : ''}</Text>
        <Body>{step.detail}</Body><Body muted>{deckLabel(step.level)} · {step.metres} m · {formatDuration(step.seconds)}</Body>
      </View>)}
      <ConfirmStep />
      <Action title="Terminer le guidage" secondary onPress={map.clearRoute} />
    </>}
    <Body muted>Plan de démonstration. Pour évacuer, suivez la signalétique et les consignes de l’équipage.</Body>
  </>;
}

function ConfirmStep() {
  const map = useNativeMap();
  return map.current && map.tracker.status !== 'arrived' ? <Action title={map.current.transfer ? `Je suis au ${deckLabel(map.current.transfer.toLevel)}` : 'Je suis arrivé à destination'} onPress={map.nextStep} /> : null;
}

export function NavigationPanel({ bottom, maxHeight, onLayout }: { bottom: number; maxHeight: number; onLayout: (event: LayoutChangeEvent) => void }) {
  const map = useNativeMap(); const c = useColors();
  const expanded = map.navigation === 'expanded';
  const placeRow = (icon: IconName, label: string, value: string, mode: string) => <Pressable accessibilityRole="button" accessibilityLabel={`${label} : ${value}. Modifier`} onPress={() => openMapOptions(mode)} style={({ pressed }) => [s.row, { opacity: pressed ? .65 : 1 }]}>
    <Icon name={icon} color={c.primary} /><View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.secondary, fontSize: 13 }}>{label}</Text><Body>{value}</Body></View><Icon name="chevron" color={c.secondary} size={16} />
  </Pressable>;
  return <View onLayout={onLayout} style={[s.panel, { bottom, maxHeight, backgroundColor: c.surface }]}>
    <View style={s.header}>
      <Pressable accessibilityRole="button" accessibilityLabel={expanded ? 'Réduire la navigation' : 'Développer la navigation'} accessibilityState={{ expanded }} onPress={() => map.setNavigation(expanded ? 'compact' : 'expanded')} style={[s.row, { flex: 1 }]}>
        <Icon name={expanded ? 'down' : 'up'} color={c.primary} size={18} /><Text accessibilityRole="header" style={[s.heading, { color: c.ink, flex: 1 }]}>{expanded ? 'Navigation' : map.tracker.status === 'arrived' ? 'Vous êtes arrivé' : map.current?.title ?? 'Préparer un trajet'}</Text>
      </Pressable>
      <RoundButton icon="close" label="Masquer la navigation, conserver le trajet" onPress={() => map.setNavigation('hidden')} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingBottom: 4 }}>
      {expanded ? <>
        {placeRow('pin', 'Départ', map.from?.label ?? 'Où êtes-vous ?', 'origin')}
        {placeRow('compass', 'Destination', map.end?.label ?? 'Où voulez-vous aller ?', 'destination')}
        {!map.from && <><Action title="Scanner un QR code pour me situer" onPress={() => openMapOptions('scan')} /><Body muted>Ou touchez le départ pour choisir votre position sur le navire.</Body></>}
        <RouteDetails />
      </> : map.route && map.current ? <>
        <Body>{map.tracker.status === 'arrived' ? map.end?.label : map.current.detail}</Body>
        <ConfirmStep />
      </> : <Pressable accessibilityRole="button" onPress={() => map.setNavigation('expanded')} style={s.row}><Body>{map.computing ? 'Calcul du trajet…' : map.end ? `Vers ${map.end.label} · compléter le départ` : 'Choisir le départ et la destination'}</Body></Pressable>}
    </ScrollView>
  </View>;
}
const s = StyleSheet.create({
  panel: { position: 'absolute', left: 16, right: 16, borderRadius: 16, paddingHorizontal: 16, paddingTop: 4, paddingBottom: 12, zIndex: 10 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heading: { fontSize: 20, fontWeight: '700' },
  row: { minHeight: 48, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
});

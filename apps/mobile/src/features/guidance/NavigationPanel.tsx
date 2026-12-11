import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { deckLabel, formatDuration } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import { tapHaptic } from '../../lib/native-feedback';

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

/**
 * Rendered inside the same system sheet as service details. The sheet opens down to the chevron:
 * `onPeek` reports that height, `onMore` opens the sheet fully to show the rest.
 */
export function NavigationContent({ onChoose, onShowMap, onPeek, onMore, expanded }: { expanded: boolean; onChoose: (mode: string) => void; onShowMap: () => void; onPeek: (bottom: number) => void; onMore: () => void }) {
  const map = useNativeMap(); const c = useColors();
  const placeRow = (icon: IconName, label: string, value: string, mode: string) => <Pressable accessibilityRole="button" accessibilityLabel={`${label} : ${value}. Modifier`} onPress={() => onChoose(mode)} style={({ pressed }) => [s.row, { opacity: pressed ? .65 : 1 }]}>
    <Icon name={icon} color={c.primary} /><View style={{ flex: 1, gap: 3 }}><Text style={{ color: c.secondary, fontSize: 13 }}>{label}</Text><Body>{value}</Body></View><Icon name="chevron" color={c.secondary} size={16} />
  </Pressable>;
  return <>
    <View style={{ gap: 16 }} onLayout={event => onPeek(event.nativeEvent.layout.y + event.nativeEvent.layout.height)}>
      {placeRow('pin', 'Départ', map.from?.label ?? 'Où êtes-vous ?', 'origin')}
      {placeRow('compass', 'Destination', map.end?.label ?? 'Où voulez-vous aller ?', 'destination')}
      {!map.from && <Action title="Scanner un QR code pour me situer" onPress={() => onChoose('scan')} />}
      {map.route && <Action title="Voir le trajet sur la carte" onPress={() => { tapHaptic(); onShowMap(); }} />}
      {!expanded && <Pressable accessibilityRole="button" accessibilityLabel="Voir la suite" onPress={onMore} style={({ pressed }) => ({ minHeight: 32, alignItems: 'center', justifyContent: 'center', opacity: pressed ? .5 : 1 })}>
        <Icon name="down" color={c.secondary} size={22} />
      </Pressable>}
    </View>
    {!map.from && <Body muted>Ou choisissez votre position en touchant le départ.</Body>}
    <Body muted>Un doigt déplace la carte ; deux doigts zooment et tournent le navire.</Body>
    <RouteDetails />
  </>;
}
const s = StyleSheet.create({
  heading: { fontSize: 20, fontWeight: '700' },
  row: { minHeight: 48, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
});

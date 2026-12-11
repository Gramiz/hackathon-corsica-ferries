import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { QrCamera } from '../../components/QrCamera';
import { onboardServices, anchorEndpoint, anchors, cabins, findParkingSpot, parseScan, resolveTarget, shipPois, type GuideEndpoint, type GuideTarget } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Action, Body, Section, Surface } from '../../components/ui';
import { ScanCode } from '../../components/ScanCode';
import { Icon } from '../../components/Icon';
import { NavigationContent, RouteDetails } from './NavigationPanel';
import { WeatherDetails } from '../weather/NativeWeather';

// Barre de titre et poignée de la feuille, au-dessus du contenu.
const sheetHeader = 48;
const navigationPeek = .46;
export default function MapOptionsScreen() {
  const { mode = 'destination', id, returnTo } = useLocalSearchParams<{ mode?: string; id?: string; returnTo?: string }>();
  const map = useNativeMap(); const trip = useTrip(); const c = useColors();
  const [query, setQuery] = useState(''); const [code, setCode] = useState(''); const [issue, setIssue] = useState('');
  const done = useRef(false);
  // Hauteur d'ouverture de la navigation : jusqu'à la flèche, en fraction de la plus grande feuille.
  const { height } = useWindowDimensions(); const inset = useSafeAreaInsets();
  const [peek, setPeek] = useState(navigationPeek);
  const [expand, setExpand] = useState(false);
  const measurePeek = (bottom: number) => {
    const fraction = (bottom + sheetHeader) / Math.max(1, height - inset.top - inset.bottom - 10);
    setPeek(Math.round(Math.min(.9, Math.max(.3, fraction)) * 100) / 100);
  };
  const close = () => router.back();
  // La flèche agrandit la navigation ; on retrouve la hauteur d'ouverture après un sous-écran.
  useEffect(() => { if (mode !== 'navigation') setExpand(false); }, [mode]);
  const completePosition = () => {
    // Recalage depuis la carte : on y revient, sans rouvrir la navigation.
    if (returnTo === 'map') { map.setNavigation('hidden'); returnToMap(); return; }
    if (returnTo === 'navigation') { map.setNavigation('hidden'); setQuery(''); router.setParams({ mode: 'navigation', returnTo: '' }); }
    else { map.setNavigation('expanded'); returnToMap(); }
  };
  const returnToMap = () => { router.dismissTo('/'); };
  const scanned = (raw: string) => {
    if (done.current) return;
    const result = parseScan(raw);
    if (!map.scan(result)) { setIssue('Ce code ne correspond pas à un repère connu du navire.'); return; }
    done.current = true;
    // QR d'une place avec un billet véhicule : on propose aussi de la retenir.
    if (result.kind === 'spot' && trip.view?.reservation.vehicle && trip.parking?.spotId !== result.spot.id) { router.replace({ pathname: '/parking', params: { place: result.spot.id } }); return; }
    AccessibilityInfo.announceForAccessibility('Votre position a été mise à jour.'); completePosition();
  };
  const choose = (target: GuideTarget) => {
    if (mode === 'origin') { const point = resolveTarget(target); if (point) map.chooseFrom(point); }
    else map.chooseTarget(target);
    completePosition();
  };
  const origin = (point: GuideEndpoint) => { map.chooseFrom(point); completePosition(); };
  const label = mode === 'weather' ? 'Météo de la traversée' : mode === 'navigation' ? 'Navigation' : mode === 'service' ? 'Mon service à bord' : mode === 'origin' ? 'Où êtes-vous ?' : mode === 'scan' ? 'Scanner un repère' : mode === 'route' ? 'Votre itinéraire' : mode === 'place' ? 'À bord' : 'Votre destination';
  const service = onboardServices.find(item => item.id === id);
  const servicePlace = service && shipPois.find(place => place.id === service.placeId);
  const poi = shipPois.find(place => place.id === id);
  // Position connue : la carte montre directement le trajet. Sinon la navigation s'ouvre pour la demander.
  const goTo = (placeId: string) => { map.chooseTarget({ kind: 'poi', id: placeId }); if (map.from) map.setNavigation('hidden'); returnToMap(); };
  const match = (text: string) => text.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'));
  const places = shipPois.filter(place => !['access', 'exit'].includes(place.category) && match(place.label));
  const myCabins = trip.view?.cabins ?? [];
  const car = trip.parking ? findParkingSpot(trip.parking.spotId) : null;
  const row = (key: string, title: string, detail: string, onPress: () => void, selected = false) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [s.row, { borderColor: c.line, opacity: pressed ? .6 : 1 }]}><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '500' }}>{title}</Text><Text style={{ color: c.secondary, fontSize: 15 }}>{detail}</Text></View><Icon name={selected ? 'check' : 'chevron'} color={c.primary} size={18} /></Pressable>;
  return <>
    <Stack.Screen options={{ title: label, sheetAllowedDetents: mode !== 'navigation' ? [.65, 1] : expand ? [1] : [peek, 1], headerLeft: returnTo === 'navigation' && mode !== 'navigation' ? () => <Pressable accessibilityRole="button" accessibilityLabel="Retour à la navigation" onPress={() => { setQuery(''); router.setParams({ mode: 'navigation', returnTo: '' }); }} style={{ minWidth: 48, minHeight: 44, justifyContent: 'center' }}><Icon name="back" color={c.primary} /></Pressable> : undefined, headerRight: () => <Pressable accessibilityRole="button" onPress={close} style={{ minHeight: 44, minWidth: 60, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 17, fontWeight: '600' }}>Fermer</Text></Pressable> }} />
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 16 }}>
      {mode === 'navigation' ? <NavigationContent onChoose={next => { done.current = false; setIssue(''); setCode(''); setQuery(''); router.setParams({ mode: next, returnTo: 'navigation' }); }} onShowMap={close} onPeek={measurePeek} onMore={() => setExpand(true)} expanded={expand} /> : mode === 'service' && service ? <>
        <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 26, fontWeight: '700' }}>{service.name}</Text>
        <Body>Quantité enregistrée : {trip.view?.services?.[service.id] ?? 0}</Body>
        {!!trip.view && (trip.view.services?.[service.id] ?? 0) > 0 && <Surface>
          <ScanCode seed={`${trip.view.reservation.ref}:${service.id}`} reference={trip.view.reservation.ref} title={service.name} detail="Présentez ce code pour utiliser cette prestation." />
        </Surface>}
        {servicePlace && <View style={{ gap: 6 }}>
          <Action title="M’y rendre" onPress={() => goTo(servicePlace.id)} />
          <Body muted>{servicePlace.label} · pont {servicePlace.deck}</Body>
        </View>}
        <Body>{service.description}</Body>
        <Body muted>Prestation de démonstration. Les conditions d’utilisation sont à confirmer auprès de l’équipage.</Body>
      </> : mode === 'scan' ? <>
        <Body>Visez le QR code d’un palier. Le scan vous situe sur le plan et recalcule votre trajet.</Body>
        <QrCamera autoRequest={returnTo === 'map'} onRead={scanned} onError={() => setIssue('La caméra est indisponible. Saisissez le code du repère ci-dessous.')} />
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>Code imprimé sous le QR</Text>
        <TextInput value={code} onChangeText={value => { setCode(value); setIssue(''); }} accessibilityLabel="Code du repère" placeholder="R-7-AV" placeholderTextColor={c.secondary} autoCapitalize="characters" autoCorrect={false} returnKeyType="go" onSubmitEditing={() => scanned(code)} style={[s.input, { backgroundColor: c.surface, color: c.ink, borderColor: c.line }]} />
        <Action title="Me situer avec ce code" disabled={!code.trim()} onPress={() => scanned(code)} />
        {!!issue && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{issue}</Text>}
      </> : mode === 'weather' && trip.view ? <WeatherDetails sailing={trip.view.sailing} /> : mode === 'place' && poi ? <>
          <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 28, fontWeight: '700' }}>{poi.label}</Text>
          <Body muted>Pont {poi.deck}</Body><Body>{poi.detail}</Body>
          <Action title="M’y rendre" onPress={() => { map.chooseTarget({ kind: 'poi', id: poi.id }); returnToMap(); }} />
          <Action title="Je suis ici" secondary onPress={() => { const point = resolveTarget({ kind: 'poi', id: poi.id }); if (point) origin(point); }} />
        </> : mode === 'route' ? <RouteDetails /> : <>
          {mode === 'origin' && <Action title="Scanner un QR code" onPress={() => router.setParams({ mode: 'scan' })} />}
          <TextInput value={query} onChangeText={setQuery} accessibilityLabel="Rechercher une cabine ou un service" placeholder="Cabine, restaurant, boutique…" placeholderTextColor={c.secondary} autoCorrect={false} style={[s.input, { backgroundColor: c.surface, color: c.ink, borderColor: c.line }]} />
          {car && match(`ma voiture ${car.id}`) && <Section title="Ma voiture">{row('car', `Place ${car.id}`, `Garage ${car.deck}`, () => choose({ kind: 'spot', id: car.id }))}</Section>}
          {myCabins.some(cabin => match(cabin.id)) && <Section title="Mes cabines">{myCabins.filter(cabin => match(cabin.id)).map(cabin => row(`my${cabin.id}`, `Cabine ${cabin.id}`, `Pont ${cabin.deck}`, () => choose({ kind: 'cabin', id: cabin.id })))}</Section>}
          {mode === 'origin' && <Section title="Repères du navire">{anchors.filter(anchor => match(`${anchor.id} ${anchor.label}`)).map(anchor => row(anchor.id, anchor.label, anchor.id, () => origin(anchorEndpoint(anchor))))}</Section>}
          <Section title="Services à bord">{places.map(place => row(place.id, place.label, `Pont ${place.deck}`, () => choose({ kind: 'poi', id: place.id })))}</Section>
          {query && <Section title="Cabines">{cabins.filter(cabin => match(cabin.id) && !myCabins.some(my => my.id === cabin.id)).slice(0, 40).map(cabin => row(cabin.id, `Cabine ${cabin.id}`, `Pont ${cabin.deck}`, () => choose({ kind: 'cabin', id: cabin.id })))}</Section>}
          {!places.length && !cabins.some(cabin => match(cabin.id)) && <Body muted>Aucun lieu trouvé. Essayez un autre nom ou numéro.</Body>}
        </>}
    </ScrollView>
  </>;
}
const s = StyleSheet.create({ row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth }, input: { minHeight: 52, borderRadius: 12, borderWidth: StyleSheet.hairlineWidth, padding: 14, fontSize: 17 } });

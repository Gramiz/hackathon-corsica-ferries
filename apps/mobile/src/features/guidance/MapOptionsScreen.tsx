import React, { useRef, useState } from 'react';
import { AccessibilityInfo, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { anchorEndpoint, anchors, cabins, deckLabel, formatDuration, parseScan, resolveTarget, shipDecks, shipPois, type GuideEndpoint, type GuideTarget } from '@corsica/shared';
import { useNativeMap } from '../../lib/native-map-context';
import { useTrip } from '../../lib/trip-context';
import { useColors } from '../../theme';
import { Action, Body, Section } from '../../components/ui';
import { Icon } from '../../components/Icon';

export default function MapOptionsScreen() {
  const { mode = 'destination', id } = useLocalSearchParams<{ mode?: string; id?: string }>();
  const map = useNativeMap(); const trip = useTrip(); const c = useColors();
  const [query, setQuery] = useState(''); const [code, setCode] = useState(''); const [issue, setIssue] = useState('');
  const [permission, requestPermission] = useCameraPermissions();
  const done = useRef(false);
  const close = () => router.back();
  const scanned = (raw: string) => {
    if (done.current) return;
    if (!map.scan(parseScan(raw))) { setIssue('Ce code ne correspond pas à un repère connu du navire.'); return; }
    done.current = true;
    AccessibilityInfo.announceForAccessibility('Votre position a été mise à jour.'); close();
  };
  const choose = (target: GuideTarget) => {
    if (mode === 'origin') { const point = resolveTarget(target); if (point) map.chooseFrom(point); }
    else map.chooseTarget(target);
    close();
  };
  const origin = (point: GuideEndpoint) => { map.chooseFrom(point); close(); };
  const label = mode === 'origin' ? 'Où êtes-vous ?' : mode === 'scan' ? 'Scanner un repère' : mode === 'decks' ? 'Choisir un pont' : mode === 'route' ? 'Votre itinéraire' : mode === 'place' ? 'À bord' : 'Votre destination';
  const poi = shipPois.find(place => place.id === id);
  const match = (text: string) => text.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr'));
  const places = shipPois.filter(place => !['access', 'exit'].includes(place.category) && match(place.label));
  const myCabins = trip.view?.cabins ?? [];
  const row = (key: string, title: string, detail: string, onPress: () => void, selected = false) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [s.row, { borderColor: c.line, opacity: pressed ? .6 : 1 }]}><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '500' }}>{title}</Text><Text style={{ color: c.secondary, fontSize: 15 }}>{detail}</Text></View><Icon name={selected ? 'check' : 'chevron'} color={c.primary} size={18} /></Pressable>;
  return <>
    <Stack.Screen options={{ title: label, headerRight: () => <Pressable accessibilityRole="button" onPress={close} style={{ minHeight: 44, minWidth: 60, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 17, fontWeight: '600' }}>Fermer</Text></Pressable> }} />
    <ScrollView keyboardShouldPersistTaps="handled" contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: c.background }} contentContainerStyle={{ padding: 20, paddingBottom: 60, gap: 16 }}>
      {mode === 'scan' ? <>
        <Body>Visez le QR code d’un palier. Le scan vous situe sur le plan et recalcule votre trajet.</Body>
        {permission?.granted ? <CameraView style={{ height: 280, borderRadius: 16, overflow: 'hidden' }} facing="back" barcodeScannerSettings={{ barcodeTypes: ['qr'] }} onBarcodeScanned={event => scanned(event.data)} onMountError={() => setIssue('La caméra est indisponible. Saisissez le code du repère ci-dessous.')} />
          : <><Body muted>La caméra est utilisée uniquement pour lire le repère. Vous pouvez aussi saisir son code.</Body><Action title={permission?.canAskAgain === false ? 'Ouvrir les réglages de la caméra' : 'Autoriser la caméra'} onPress={() => { if (permission?.canAskAgain === false) void Linking.openSettings(); else void requestPermission(); }} /></>}
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>Code imprimé sous le QR</Text>
        <TextInput value={code} onChangeText={value => { setCode(value); setIssue(''); }} accessibilityLabel="Code du repère" placeholder="R-7-AV" placeholderTextColor={c.secondary} autoCapitalize="characters" autoCorrect={false} returnKeyType="go" onSubmitEditing={() => scanned(code)} style={[s.input, { backgroundColor: c.surface, color: c.ink, borderColor: c.line }]} />
        <Action title="Me situer avec ce code" disabled={!code.trim()} onPress={() => scanned(code)} />
        {!!issue && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{issue}</Text>}
      </> : mode === 'decks' ? [...shipDecks].reverse().map(deck => row(deck.id, `${deck.level < 4 ? 'Garage' : 'Pont'} ${deck.id}`, deck.label, () => { map.setDeck(deck.id); close(); }, map.deck === deck.id))
        : mode === 'place' && poi ? <>
          <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 28, fontWeight: '700' }}>{poi.label}</Text>
          <Body muted>Pont {poi.deck}</Body><Body>{poi.detail}</Body>
          <Action title="M’y rendre" onPress={() => { map.chooseTarget({ kind: 'poi', id: poi.id }); close(); }} />
          <Action title="Je suis ici" secondary onPress={() => { const point = resolveTarget({ kind: 'poi', id: poi.id }); if (point) origin(point); }} />
        </> : mode === 'route' ? <>
          {trip.error && <Body muted>Informations de connexion à actualiser. La disponibilité des ascenseurs peut avoir changé.</Body>}
          <View style={s.row}><View style={{ flex: 1 }}><Body>Sans escalier</Body><Body muted>Utiliser les ascenseurs</Body></View><Switch accessibilityLabel="Trajet sans escalier" value={map.stepFree} onValueChange={map.setStepFree} /></View>
          {map.blocked.length > 0 && <Body>Un ascenseur est indisponible. Le calcul en tient compte.</Body>}
          {map.computing && <Body>Calcul du trajet…</Body>}
          {!map.route && !map.computing && <Body>{map.from && map.target ? 'Aucun trajet compatible avec ces options. Choisissez un autre départ ou demandez de l’aide à l’accueil.' : 'Choisissez un départ et une destination sur la carte.'}</Body>}
          {map.route && <>
            <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 24, fontWeight: '700' }}>{map.tracker.status === 'arrived' ? 'Vous êtes arrivé' : `${map.route.metres} m · ${formatDuration(map.route.seconds)}`}</Text>
            <Body>{map.from?.label} → {map.end?.label}</Body>
            {map.route.steps.map((step, index) => <View key={index} style={{ gap: 6, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
              <Text style={{ color: c.ink, fontSize: 20, fontWeight: index === map.tracker.step ? '700' : '500' }}>{index + 1}. {step.title}{index < map.tracker.step ? ' · terminée' : ''}</Text>
              <Body>{step.detail}</Body><Body muted>{deckLabel(step.level)} · {step.metres} m · {formatDuration(step.seconds)}</Body>
            </View>)}
            {map.current && map.tracker.status !== 'arrived' && <Action title={map.current.transfer ? `Je suis arrivé au ${deckLabel(map.current.transfer.toLevel)}` : 'Je suis arrivé à destination'} onPress={map.nextStep} />}
            <Action title="Terminer le guidage" secondary onPress={() => { map.clearRoute(); close(); }} />
          </>}
          <Body muted>Plan de démonstration. Pour évacuer, suivez la signalétique et les consignes de l’équipage.</Body>
        </> : <>
          {mode === 'origin' && <Action title="Scanner un QR code" onPress={() => router.setParams({ mode: 'scan' })} />}
          <TextInput value={query} onChangeText={setQuery} accessibilityLabel="Rechercher une cabine ou un service" placeholder="Cabine, restaurant, boutique…" placeholderTextColor={c.secondary} autoCorrect={false} style={[s.input, { backgroundColor: c.surface, color: c.ink, borderColor: c.line }]} />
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

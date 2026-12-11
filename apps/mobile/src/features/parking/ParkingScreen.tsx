import React, { useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Text, TextInput, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { findParkingSpot, parseScan, type ParkingSpot } from '@corsica/shared';
import { Action, Body, Page, Surface } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { QrCamera } from '../../components/QrCamera';
import { useTrip } from '../../lib/trip-context';
import { useNativeMap } from '../../lib/native-map-context';
import { tapHaptic } from '../../lib/native-feedback';
import { useColors } from '../../theme';

const spotName = (spot: ParkingSpot) => `Garage ${spot.deck} · file ${spot.lane} · place ${spot.number}`;

/** Ma voiture : on scanne le QR code de sa place en sortant, on s'y fait guider au débarquement. */
export default function ParkingScreen() {
  const { place } = useLocalSearchParams<{ place?: string }>();
  const trip = useTrip(); const map = useNativeMap(); const c = useColors();
  // Place lue, en attente de confirmation : un lien ou un scan n'écrase jamais la place sans accord.
  const [read, setRead] = useState<ParkingSpot | null>(null);
  const [dismissed, setDismissed] = useState('');
  const [replacing, setReplacing] = useState(false);
  const [code, setCode] = useState(''); const [issue, setIssue] = useState(''); const [busy, setBusy] = useState(false);
  const lastRead = useRef('');
  const linked = place && place !== dismissed ? findParkingSpot(place) : null;
  const saved = trip.parking ? findParkingSpot(trip.parking.spotId) : null;
  const candidate = read ?? linked;
  const confirming = candidate && candidate.id !== saved?.id ? candidate : null;
  const vehicle = trip.view?.reservation.vehicle ?? null;

  const reset = () => { setRead(null); setDismissed(place ?? ''); setReplacing(false); setCode(''); setIssue(''); };
  const scanned = (raw: string) => {
    // La caméra renvoie le même code en continu.
    if (raw === lastRead.current) return;
    lastRead.current = raw;
    const result = parseScan(raw);
    if (result.kind !== 'spot') { setIssue(result.kind === 'anchor' ? 'Ce code est un repère de palier, pas une place de garage.' : 'Ce code ne correspond à aucune place. Le code d’une place ressemble à 3-B-12.'); return; }
    tapHaptic(); setIssue('');
    if (result.spot.id === saved?.id) { reset(); AccessibilityInfo.announceForAccessibility('C’est déjà votre place enregistrée.'); return; }
    setRead(result.spot);
    AccessibilityInfo.announceForAccessibility(`${spotName(result.spot)} reconnue.`);
  };
  const save = async (spot: ParkingSpot) => {
    setBusy(true); setIssue('');
    const result = await trip.saveParking(spot.id);
    setBusy(false);
    if (result.status === 'refused') { setIssue(result.message); return; }
    reset(); tapHaptic();
    AccessibilityInfo.announceForAccessibility(result.status === 'offline' ? 'Place gardée sur votre téléphone.' : 'Place enregistrée.');
  };
  const guide = (spot: ParkingSpot) => { map.chooseTarget({ kind: 'spot', id: spot.id }); router.dismissTo('/'); };
  const clear = () => Alert.alert('Oublier cette place ?', 'Vous pourrez en scanner une autre.', [
    { text: 'Annuler', style: 'cancel' },
    { text: 'Oublier', style: 'destructive', onPress: () => { setIssue(''); lastRead.current = ''; void trip.clearParking().catch(() => setIssue('Impossible d’effacer sans réseau. Réessayez, ou scannez votre nouvelle place.')); } },
  ]);
  const error = issue || trip.parkingIssue;
  const heading = (text: string) => <Text accessibilityRole="header" style={{ color: c.ink, fontSize: 24, fontWeight: '700' }}>{text}</Text>;

  return <Page withHeader onRefresh={trip.refresh}>
    {trip.view && !vehicle ? <Body>Votre billet {trip.view.reservation.ref} ne comprend pas de véhicule : il n’y a pas de place à enregistrer.</Body>
      : confirming ? <>
        <Surface>
          {heading(`Place ${confirming.id}`)}
          <Body>{spotName(confirming)}</Body>
          {!!saved && <Body muted>Elle remplacera la place {saved.id}.</Body>}
        </Surface>
        <Action title="Enregistrer ma place" busy={busy} onPress={() => void save(confirming)} />
        <Action title="Annuler" secondary disabled={busy} onPress={reset} />
      </> : saved && !replacing ? <>
        <Surface>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="car" color={c.primary} size={32} />{heading(`Place ${saved.id}`)}</View>
          <Body>{spotName(saved)}</Body>
          <Body muted>{trip.parking?.pending ? 'Gardée sur ce téléphone. Elle sera envoyée dès que le réseau revient.' : 'Place enregistrée avec votre billet.'}</Body>
        </Surface>
        <Action title="Me guider vers ma voiture" onPress={() => guide(saved)} />
        <Action title="Scanner une autre place" secondary onPress={() => { lastRead.current = ''; setReplacing(true); }} />
        <Action title="Oublier cette place" secondary onPress={clear} />
        <Body muted>Les garages sont fermés pendant la traversée : attendez l’annonce de l’équipage.</Body>
      </> : <>
        <Body>En quittant votre voiture, scannez le QR code de votre place. Vous pourrez la retrouver au débarquement, même sans réseau.</Body>
        <QrCamera onRead={scanned} onError={() => setIssue('La caméra est indisponible. Saisissez le code de la place.')} />
        <Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>Code imprimé sous le QR</Text>
        <TextInput value={code} onChangeText={value => { setCode(value); setIssue(''); lastRead.current = ''; }} accessibilityLabel="Code de la place" placeholder="3-B-12" placeholderTextColor={c.secondary} autoCapitalize="characters" autoCorrect={false} returnKeyType="go" onSubmitEditing={() => scanned(code)} style={{ minHeight: 52, borderRadius: 12, padding: 14, fontSize: 17, backgroundColor: c.surface, color: c.ink }} />
        <Action title="Trouver cette place" disabled={!code.trim()} onPress={() => { lastRead.current = ''; scanned(code); }} />
        {!!saved && <Action title="Garder ma place actuelle" secondary onPress={reset} />}
      </>}
    {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{error}</Text>}
    {!trip.view && !!trip.error && <Body muted>{trip.error} La place reste gardée sur ce téléphone.</Body>}
  </Page>;
}

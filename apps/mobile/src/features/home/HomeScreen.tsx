import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { describeCabinTypes } from '@corsica/shared';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useTrip } from '../../lib/trip-context';
import { useReservation } from '../../lib/reservation-context';
import { useNativeMap } from '../../lib/native-map-context';
import { useColors } from '../../theme';
import { BoardingPass } from './BoardingPass';
import { WalletButton } from './WalletButton';

export default function HomeScreen() {
  const c = useColors(); const trip = useTrip(); const map = useNativeMap();
  const { openSelection } = useReservation();
  const [issue, setIssue] = useState(''); const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => { setIssue(''); setBusy(true); try { await action(); } catch (error) { setIssue(error instanceof Error ? error.message : 'Action impossible.'); } finally { setBusy(false); } };
  const { view } = trip;
  if (!view) return <Page onRefresh={trip.refresh}><Title title="Mon billet" /><Body muted>{trip.error || 'Chargement de votre billet…'}</Body>{trip.error && <Action title="Réessayer" onPress={() => void trip.refresh()} />}</Page>;
  const { reservation, cabins, role } = view;
  return <Page onRefresh={trip.refresh}>
    <Title title="Mon billet" />
    {trip.recorded && <Body style={{ color: c.success }}>Vos cabines ont été enregistrées.</Body>}
    {(trip.error || trip.cached) && <Surface><Body muted>Dernier billet enregistré sur ce téléphone. Tirez vers le bas pour actualiser.</Body></Surface>}
    <BoardingPass view={view} />
    <WalletButton reference={reservation.ref} />
    <Section title={reservation.cabinCount > 1 ? 'Mes cabines' : 'Ma cabine'}>
      {reservation.cabinTypes?.length > 0 && <Body>{describeCabinTypes(reservation.cabinTypes)}</Body>}
      {cabins.length > 0 ? <Surface style={{ gap: 0 }}>{cabins.map((cabin, index) => <Pressable key={cabin.id} accessibilityRole="button" accessibilityLabel={`Rejoindre la cabine ${cabin.id}, pont ${cabin.deck}`} onPress={() => { map.chooseTarget({ kind: 'cabin', id: cabin.id }); router.navigate('/'); }} style={({ pressed }) => ({ minHeight: 72, paddingVertical: 12, borderTopWidth: index ? StyleSheet.hairlineWidth : 0, borderColor: c.line, flexDirection: 'row', gap: 12, alignItems: 'center', opacity: pressed ? .65 : 1 })}>
        <Icon name="bed" color={c.primary} /><View style={{ flex: 1 }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '600' }}>Cabine {cabin.id}</Text><Body muted>Pont {cabin.deck}{cabin.window ? ' · hublot' : ' · intérieure'}{cabin.accessible ? ' · PMR' : ''}</Body></View><Icon name="compass" color={c.primary} />
      </Pressable>)}</Surface> : <Body muted>{reservation.cabinCount ? role === 'member' ? 'Le capitaine de votre groupe choisit les cabines.' : 'Choisissez les numéros des cabines prévues dans votre réservation.' : 'Ce billet ne comprend pas de cabine.'}</Body>}
      {/* Une fois les cabines choisies, le titulaire n'a plus de bouton de modification. */}
      {!!reservation.cabinCount && (!cabins.length || role === 'member') && <Action title={cabins.length ? 'Voir mes cabines' : role === 'member' ? 'Voir le plan des cabines' : 'Choisir mes cabines'} secondary busy={busy} onPress={() => void run(async () => { openSelection(await trip.loadSelection()); router.push('/cabins'); })} />}
    </Section>
    {!!reservation.vehicle && <Section title="Ma voiture">
      <Body muted>{trip.parking ? `Place ${trip.parking.spotId}${trip.parking.pending ? ' · en attente de réseau' : ''}` : 'Scannez le QR code de votre place en quittant le garage.'}</Body>
      <Action title={trip.parking ? 'Retrouver ma voiture' : 'Enregistrer ma place'} secondary onPress={() => router.push('/parking')} />
    </Section>}
    {!!issue && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{issue}</Text>}
    <Body muted>Données de démonstration. La carte d’embarquement officielle est fournie par votre transporteur.</Body>
  </Page>;
}

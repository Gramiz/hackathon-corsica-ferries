import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { describeCabinTypes } from '@corsica/shared';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useTrip } from '../../lib/trip-context';
import { useReservation } from '../../lib/reservation-context';
import { useNativeMap } from '../../lib/native-map-context';
import { useColors } from '../../theme';

export default function HomeScreen() {
  const c = useColors(); const trip = useTrip(); const map = useNativeMap();
  const { openSelection } = useReservation();
  const [code, setCode] = useState(''); const [issue, setIssue] = useState(''); const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => { setIssue(''); setBusy(true); try { await action(); } catch (error) { setIssue(error instanceof Error ? error.message : 'Action impossible.'); } finally { setBusy(false); } };
  const { view } = trip;
  if (!view) return <Page><Title title="Mon billet" /><Body muted>{trip.error || 'Chargement de votre billet…'}</Body>{trip.error && <Action title="Réessayer" onPress={() => void trip.refresh()} />}</Page>;
  const { reservation, sailing, cabins, group, role } = view;
  return <Page>
    <Title title="Mon billet" subtitle={`Réservation ${reservation.ref}`} />
    {trip.recorded && <Body style={{ color: c.success }}>Vos cabines ont été enregistrées.</Body>}
    {(trip.error || trip.cached) && <Surface><Body muted>Dernier billet enregistré sur ce téléphone. Les informations sont à actualiser.</Body><Action title="Actualiser" secondary onPress={() => void trip.refresh()} /></Surface>}
    <Surface>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="ferry" size={28} color={c.primary} /><Text style={{ color: c.ink, fontSize: 24, fontWeight: '700', flex: 1 }}>{sailing.departure} → {sailing.arrival}</Text></View>
      <Body>{new Date(`${sailing.date}T12:00:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</Body>
      <Text style={{ color: c.ink, fontSize: 28, fontWeight: '600', fontVariant: ['tabular-nums'] }}>{sailing.departureTime} → {sailing.arrivalTime}</Text>
      <Body muted>{sailing.vesselName}</Body>
      <Body>{reservation.holderName}</Body>
      <Body muted>{reservation.passengers.length} voyageurs{reservation.vehicle ? ` · ${reservation.vehicle.label}` : ''}</Body>
    </Surface>
    <Section title={reservation.cabinCount > 1 ? 'Mes cabines' : 'Ma cabine'}>
      {reservation.cabinTypes?.length > 0 && <Body>{describeCabinTypes(reservation.cabinTypes)}</Body>}
      {cabins.length > 0 ? cabins.map(cabin => <Surface key={cabin.id}>
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}><Icon name="bed" color={c.primary} /><View style={{ flex: 1 }}><Text style={{ color: c.ink, fontSize: 22, fontWeight: '700' }}>Cabine {cabin.id}</Text><Body muted>Pont {cabin.deck}{cabin.window ? ' · hublot' : ' · intérieure'}{cabin.accessible ? ' · PMR' : ''}</Body></View></View>
        <Action title="Rejoindre cette cabine" onPress={() => { map.chooseTarget({ kind: 'cabin', id: cabin.id }); router.navigate('/'); }} />
      </Surface>) : <Body muted>{reservation.cabinCount ? role === 'member' ? 'Le capitaine de votre groupe choisit les cabines.' : 'Choisissez les numéros des cabines prévues dans votre réservation.' : 'Ce billet ne comprend pas de cabine.'}</Body>}
      {!!reservation.cabinCount && <Action title={cabins.length ? role === 'member' ? 'Voir mes cabines' : 'Modifier mes cabines' : role === 'member' ? 'Voir le plan des cabines' : 'Choisir mes cabines'} secondary busy={busy} onPress={() => void run(async () => { openSelection(await trip.loadSelection()); router.push('/cabins'); })} />}
    </Section>
    <Section title="Voyageurs"><Surface>{reservation.passengers.map((person, i) => <Body key={`${person.name}-${i}`}>{person.name}{person.kind === 'child' ? ' · enfant' : person.kind === 'baby' ? ' · bébé' : ''}</Body>)}</Surface></Section>
    <Section title="Voyager ensemble">
      {group ? <Surface><Text style={{ color: c.ink, fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{group.code}</Text>{group.members.map(member => <Body key={member.ref}>{member.holderName} · {member.captain ? 'Capitaine' : 'Invité'}</Body>)}<Action title="Quitter le groupe" secondary busy={busy} onPress={() => void run(trip.leaveGroup)} /></Surface> : <>
        <Action title="Créer un groupe" secondary busy={busy} onPress={() => void run(trip.createGroup)} />
        <TextInput value={code} onChangeText={value => setCode(value.toUpperCase())} placeholder="Code du groupe" placeholderTextColor={c.secondary} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Code du groupe" style={{ minHeight: 52, borderRadius: 12, backgroundColor: c.surface, padding: 14, color: c.ink, fontSize: 17 }} />
        <Action title="Rejoindre le groupe" busy={busy} onPress={() => void run(() => trip.joinGroup(code))} disabled={!code.trim()} />
      </>}
    </Section>
    {!!issue && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{issue}</Text>}
    <Body muted>Données de démonstration. La carte d’embarquement officielle est fournie par votre transporteur.</Body>
    <Section title="Dossiers de démonstration">{trip.demoReservations.filter(item => item.ref !== reservation.ref).map(item => <Action key={item.ref} title={item.label} secondary onPress={() => trip.setRef(item.ref)} />)}</Section>
  </Page>;
}

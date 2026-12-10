import React, { useState } from 'react';
import { TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { firstNameOf } from '@corsica/shared';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { useTrip } from '../../lib/trip-context';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';

// Version native compacte de l'accueil ; le livrable principal est la version web (HomeScreen.web.tsx).
export default function HomeScreen() {
  const c = useColors();
  const trip = useTrip();
  const { openSelection } = useReservation();
  const [code, setCode] = useState('');
  const [issue, setIssue] = useState('');
  const { view } = trip;
  const run = async (action: () => Promise<unknown>) => { setIssue(''); try { await action(); } catch (error) { setIssue(error instanceof Error ? error.message : 'Action impossible.'); } };
  if (!view) return <Page><Title title="Mon voyage" /><Body muted>{trip.error || 'Chargement de votre billet…'}</Body></Page>;
  const { reservation, sailing, cabins, group, role } = view;
  return <Page>
    {trip.recorded && <Surface style={{ backgroundColor: '#E3F4EB' }}><Body style={{ color: c.success, fontWeight: '700' }}>{trip.view?.cabins.length === 1 ? 'Votre cabine a bien été enregistrée' : 'Vos cabines ont bien été enregistrées'}</Body></Surface>}
    <Title title={trip.recorded ? 'TOUT EST PRÊT POUR VOTRE TRAVERSÉE' : `Bonjour ${firstNameOf(reservation.holderName)}`} />
    <Surface>
      <Body style={{ fontSize: 26, fontWeight: '800' }}>{sailing.departure.toUpperCase()} → {sailing.arrival.toUpperCase()}</Body>
      <Body>{sailing.date} · {sailing.departureTime} → {sailing.arrivalTime} · {sailing.vesselName}</Body>
      <Body muted>{reservation.passengers.length} voyageurs{reservation.vehicle ? ` · ${reservation.vehicle.label}` : ''} · Réf. {reservation.ref}</Body>
    </Surface>
    <Section title={reservation.cabinCount ? 'Cabines' : 'Pas de cabine sur ce billet'}>
      {!!reservation.cabinCount && (cabins.length
        ? <Body>{cabins.map(cabin => `${cabin.id} (pont ${cabin.deck})${cabin.chosenByRef !== reservation.ref ? ` · choisie par ${cabin.chosenByName}` : ''}`).join('\n')}</Body>
        : <Body muted>{role === 'member' ? 'Le capitaine du groupe choisit les cabines.' : `${reservation.cabinCount} cabine(s) à choisir.`}</Body>)}
      {!!reservation.cabinCount && <Action title={cabins.length ? (role === 'member' ? 'Voir sur le plan' : 'Modifier') : role === 'member' ? 'Voir le plan' : 'CHOISIR MES CABINES'} onPress={() => void run(async () => { openSelection(await trip.loadSelection()); router.push('/cabins'); })} />}
    </Section>
    <Section title="Voyager ensemble">
      {group ? <Surface><Body style={{ fontSize: 22, fontWeight: '800' }}>{group.code}</Body>{group.members.map(member => <Body key={member.ref}>{member.holderName} · {member.captain ? 'Capitaine' : 'Invité'}</Body>)}</Surface> : <>
        <Action title="Créer un groupe" secondary onPress={() => void run(trip.createGroup)} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={code} onChangeText={value => setCode(value.toUpperCase())} placeholder="MER-4821" accessibilityLabel="Code du groupe" style={{ flex: 1, minHeight: 48, borderRadius: 10, borderWidth: 1, borderColor: c.line, paddingHorizontal: 12, color: c.ink }} />
          <Action title="Rejoindre" onPress={() => void run(() => trip.joinGroup(code))} disabled={!code.trim()} />
        </View>
      </>}
      {!!issue && <Body style={{ color: c.danger }}>{issue}</Body>}
    </Section>
  </Page>;
}

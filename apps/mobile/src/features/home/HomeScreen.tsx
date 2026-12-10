import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { describeCabinTypes } from '@corsica/shared';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useTrip } from '../../lib/trip-context';
import { useReservation } from '../../lib/reservation-context';
import { useNativeMap } from '../../lib/native-map-context';
import { useColors } from '../../theme';
import { BoardingPass } from './BoardingPass';

export default function HomeScreen() {
  const c = useColors(); const trip = useTrip(); const map = useNativeMap();
  const { openSelection } = useReservation();
  const [groupOpen, setGroupOpen] = useState(false);
  const [code, setCode] = useState(''); const [issue, setIssue] = useState(''); const [busy, setBusy] = useState(false);
  const run = async (action: () => Promise<unknown>) => { setIssue(''); setBusy(true); try { await action(); } catch (error) { setIssue(error instanceof Error ? error.message : 'Action impossible.'); } finally { setBusy(false); } };
  const { view } = trip;
  if (!view) return <Page><Title title="Mon billet" /><Body muted>{trip.error || 'Chargement de votre billet…'}</Body>{trip.error && <Action title="Réessayer" onPress={() => void trip.refresh()} />}</Page>;
  const { reservation, cabins, group, role } = view;
  return <Page>
    <Title title="Mon billet" />
    {trip.recorded && <Body style={{ color: c.success }}>Vos cabines ont été enregistrées.</Body>}
    {(trip.error || trip.cached) && <Surface><Body muted>Dernier billet enregistré sur ce téléphone. Les informations sont à actualiser.</Body><Action title="Actualiser" secondary onPress={() => void trip.refresh()} /></Surface>}
    <BoardingPass view={view} />
    <Section title={reservation.cabinCount > 1 ? 'Mes cabines' : 'Ma cabine'}>
      {reservation.cabinTypes?.length > 0 && <Body>{describeCabinTypes(reservation.cabinTypes)}</Body>}
      {cabins.length > 0 ? <Surface style={{ gap: 0 }}>{cabins.map((cabin, index) => <Pressable key={cabin.id} accessibilityRole="button" accessibilityLabel={`Rejoindre la cabine ${cabin.id}, pont ${cabin.deck}`} onPress={() => { map.chooseTarget({ kind: 'cabin', id: cabin.id }); router.navigate('/'); }} style={({ pressed }) => ({ minHeight: 72, paddingVertical: 12, borderTopWidth: index ? StyleSheet.hairlineWidth : 0, borderColor: c.line, flexDirection: 'row', gap: 12, alignItems: 'center', opacity: pressed ? .65 : 1 })}>
        <Icon name="bed" color={c.primary} /><View style={{ flex: 1 }}><Text style={{ color: c.ink, fontSize: 20, fontWeight: '600' }}>Cabine {cabin.id}</Text><Body muted>Pont {cabin.deck}{cabin.window ? ' · hublot' : ' · intérieure'}{cabin.accessible ? ' · PMR' : ''}</Body></View><Icon name="compass" color={c.primary} />
      </Pressable>)}</Surface> : <Body muted>{reservation.cabinCount ? role === 'member' ? 'Le capitaine de votre groupe choisit les cabines.' : 'Choisissez les numéros des cabines prévues dans votre réservation.' : 'Ce billet ne comprend pas de cabine.'}</Body>}
      {!!reservation.cabinCount && <Action title={cabins.length ? role === 'member' ? 'Voir mes cabines' : 'Modifier mes cabines' : role === 'member' ? 'Voir le plan des cabines' : 'Choisir mes cabines'} secondary busy={busy} onPress={() => void run(async () => { openSelection(await trip.loadSelection()); router.push('/cabins'); })} />}
    </Section>
    <Section title="Voyager ensemble">
      <Pressable accessibilityRole="button" accessibilityLabel={group ? `Votre groupe ${group.code}. Afficher les options` : 'Créer ou rejoindre un groupe'} accessibilityState={{ expanded: groupOpen }} onPress={() => setGroupOpen(!groupOpen)} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="people" color={c.primary} /><View style={{ flex: 1 }}><Body>{group ? `Groupe ${group.code}` : 'Créer ou rejoindre un groupe'}</Body><Body muted>{group ? `${group.members.length} dossiers réunis` : 'Choisir des cabines proches de vos compagnons'}</Body></View><Icon name={groupOpen ? 'up' : 'down'} color={c.primary} size={16} /></Pressable>
      {groupOpen && <>
      {group ? <Surface><Text style={{ color: c.ink, fontSize: 24, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{group.code}</Text>{group.members.map(member => <Body key={member.ref}>{member.holderName} · {member.captain ? 'Capitaine' : 'Invité'}</Body>)}<Action title="Quitter le groupe" secondary busy={busy} onPress={() => void run(trip.leaveGroup)} /></Surface> : <>
        <Action title="Créer un groupe" secondary busy={busy} onPress={() => void run(trip.createGroup)} />
        <TextInput value={code} onChangeText={value => setCode(value.toUpperCase())} placeholder="Code du groupe" placeholderTextColor={c.secondary} autoCapitalize="characters" autoCorrect={false} accessibilityLabel="Code du groupe" style={{ minHeight: 52, borderRadius: 12, backgroundColor: c.surface, padding: 14, color: c.ink, fontSize: 17 }} />
        <Action title="Rejoindre le groupe" busy={busy} onPress={() => void run(() => trip.joinGroup(code))} disabled={!code.trim()} />
      </>}
      </>}
    </Section>
    {!!issue && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 17 }}>{issue}</Text>}
    <Body muted>Données de démonstration. La carte d’embarquement officielle est fournie par votre transporteur.</Body>

  </Page>;
}

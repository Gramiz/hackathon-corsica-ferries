import { notify } from '../../lib/notify';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { crossingPrice, formatDate, formatPrice, passengerLabel, vehicleLabels } from '@corsica/shared';
import { useReservation } from '../../lib/reservation-context';
import { useBoat } from '../../lib/boat-context';
import { useAccount } from '../../lib/account-context';
import { useColors } from '../../theme';
import { Action, Body, Connection, Page, Section, Surface, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Panel } from './components';
import { AccountForm } from '../account/AccountForm';

export default function CheckoutScreen() {
  const c = useColors(); const { sailing, search, selected, reset } = useReservation();
  const { state, error, loading, connected, refresh, mutate, group } = useBoat(); const { account } = useAccount();
  const [busy, setBusy] = useState(false); const [login, setLogin] = useState(false);
  const cabins = state?.cabins.filter(cabin => selected.includes(cabin.id)) ?? [];
  if (!sailing) return <Page withHeader><Title title="Votre traversée" /><Body>Retrouvez les départs disponibles pour préparer votre voyage.</Body><Action title="Rechercher une traversée" onPress={() => router.replace('/')} /></Page>;
  const crossing = crossingPrice(sailing,search); const cabinCents = cabins.reduce((sum,cabin) => sum + cabin.priceCents,0);
  const valid = !search.wantsCabin || (cabins.length === selected.length && cabins.reduce((sum,cabin) => sum+cabin.capacity,0) >= search.adults+search.children+search.babies && (!search.accessible || cabins.some(c => c.accessible)));
  async function confirm() {
    if (!sailing || busy) return;
    setBusy(true);
    try {
      await mutate('/bookings', { cabinIds: search.wantsCabin ? selected : [], journey: { sailingId: sailing.id, search } });
      reset(); router.replace('/trip');
    } catch (e) { notify.alert('Réservation impossible', e instanceof Error ? e.message : 'Réessayez dans quelques instants.'); }
    finally { setBusy(false); }
  }
  return <Page withHeader><Title title="Prêts à embarquer ?" subtitle="Vérifiez votre réservation de démonstration." /><Connection connected={connected} error={error} retry={() => void refresh()} />
    <Surface><View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}><Icon name="ferry" color={c.primary} /><Body style={{ fontWeight: '700' }}>{sailing.vesselName}</Body></View><Text style={{ color: c.ink, fontSize: 26, fontWeight: '700' }}>{sailing.departure} → {sailing.arrival}</Text><Body>{formatDate(sailing.date)}</Body><Body muted>{sailing.departureTime} → {sailing.arrivalTime} le lendemain · {sailing.duration}</Body></Surface>
    <Section title="Les voyageurs"><Body>{passengerLabel(search)}</Body><Body muted>{vehicleLabels[search.vehicle]}{['car','van'].includes(search.vehicle) ? ` · ${search.vehicleLength} · ${search.vehicleHeight}` : ''}{search.pets ? ` · ${search.pets} animal(aux)` : ''}</Body></Section>
    <Section title="Votre cabine">{cabins.map(cabin => <View key={cabin.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 10 }}><Icon name="bed" color={c.primary} /><View style={{ flex: 1 }}><Body style={{ fontWeight: '600' }}>Cabine {cabin.id} · Pont {cabin.deck}</Body><Body muted>{cabin.capacity} couchages · {cabin.window ? 'Hublot' : 'Intérieure'}</Body></View><Body>{formatPrice(cabin.priceCents)}</Body></View>)}{!search.wantsCabin && <Body muted>Voyage sans cabine.</Body>}<Pressable accessibilityRole="button" onPress={() => search.wantsCabin ? router.push('/cabins') : router.back()} style={{ minHeight: 48, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 15, fontWeight: '600' }}>Modifier mon choix</Text></Pressable></Section>
    <Section title="Votre profil">{account ? <Body>Bonjour {account.name} · groupe {group}</Body> : <><Body muted>Vous utilisez une session de démonstration. La connexion est facultative pour ce prototype.</Body><Action secondary title="Me connecter ou créer un compte de test" onPress={() => setLogin(true)} /></>}</Section>
    <Surface><View style={row}><Body muted>Traversée et véhicule</Body><Body>{formatPrice(crossing)}</Body></View><View style={row}><Body muted>Cabines</Body><Body>{formatPrice(cabinCents)}</Body></View><View style={{ ...row, paddingTop: 16, borderTopWidth: 1, borderColor: c.line }}><Body style={{ fontSize: 21, fontWeight: '700' }}>Total de démonstration</Body><Text style={{ color: c.ink, fontSize: 26, fontWeight: '700' }}>{formatPrice(crossing+cabinCents)}</Text></View><Body muted>Aucun paiement. Ce billet ne permettra pas d’embarquer sur un navire réel.</Body><Action title="Confirmer la réservation de démo" onPress={() => void confirm()} disabled={!valid || !!error || loading || !state} busy={busy} />{!valid && <Body style={{ color: c.danger }}>Choisissez des cabines compatibles avec tous vos voyageurs.</Body>}</Surface>
    <Panel title="Votre compte de test" visible={login} onClose={() => setLogin(false)}><AccountForm onDone={() => setLogin(false)} /></Panel>
  </Page>;
}
const row = { flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, gap: 14 };

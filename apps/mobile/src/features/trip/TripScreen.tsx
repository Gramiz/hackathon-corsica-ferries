import React from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { boat, formatDate, formatPrice, passengerLabel } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';
import { Action, Body, Connection, Page, Surface, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
export default function TripScreen() {
  const { state, connected, error, refresh, setDestination } = useBoat(); const { setActiveSailingId } = useReservation(); const c = useColors();
  return <Page><Title title="Mes voyages" subtitle="Votre billet et votre cabine, au même endroit." /><Connection connected={connected} error={error} retry={() => void refresh()} />
    {!state?.bookings.length && <Surface><Icon name="ticket" size={40} color={c.primary} /><Body style={{ fontWeight: '700', fontSize: 23 }}>La mer vous attend.</Body><Body muted>Préparez votre première traversée et choisissez votre cabine dans le bateau.</Body><Action title="Trouver une traversée" onPress={() => router.navigate('/')} /></Surface>}
    {state?.bookings.map(booking => <Surface key={booking.id}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="ticket" color={c.primary} /><Text style={{ color: c.primary, fontSize: 14, fontWeight: '700' }}>RÉSERVATION DE DÉMONSTRATION</Text></View>
      <Text style={{ color: c.ink, fontSize: 27, fontWeight: '700' }}>{booking.journey ? `${booking.journey.sailing.departure} → ${booking.journey.sailing.arrival}` : boat.voyage}</Text>
      {booking.journey && <><Body>{formatDate(booking.journey.sailing.date)}</Body><Body muted>{booking.journey.sailing.departureTime} → {booking.journey.sailing.arrivalTime} le lendemain · {booking.journey.sailing.vesselName}</Body><Body muted>{passengerLabel(booking.journey.search)}</Body></>}
      <View style={{ paddingVertical: 18, borderTopWidth: 1, borderBottomWidth: 1, borderColor: c.line, gap: 8 }}><Body muted>{booking.cabinIds.length > 1 ? 'Vos cabines' : 'Votre cabine'}</Body><Text style={{ color: c.ink, fontSize: 30, fontWeight: '700' }}>{booking.cabinIds.join(' · ') || 'Sans cabine'}</Text><Body muted>{booking.cabinIds.length ? `Pont${new Set(booking.cabinIds.map(id=>id[0])).size>1?'s':''} ${[...new Set(booking.cabinIds.map(id=>id[0]))].join(' · ')}` : 'Accès aux espaces communs'}</Body></View>
      <Body>{formatPrice(booking.totalCents)} · confirmé dans la démo</Body><Body muted>Groupe {booking.groupId} · réf. {booking.id.slice(0,8).toUpperCase()}</Body>
      {booking.cabinIds.map(id => <Action key={id} title={`Rejoindre la cabine ${id}`} onPress={() => { setActiveSailingId(booking.sailingId ?? 'legacy'); setDestination(id); router.push('/guidance'); }} />)}
      <Text style={{ color: c.secondary, fontSize: 12, lineHeight: 18 }}>Ce billet de prototype n’est pas valable pour embarquer. Les données commerciales et la localisation sont simulées.</Text>
    </Surface>)}
  </Page>;
}

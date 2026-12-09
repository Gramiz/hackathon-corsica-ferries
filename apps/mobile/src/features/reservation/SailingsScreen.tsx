import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { crossingPrice, demoSailings, formatDate, formatPrice, localDate, passengerLabel, vehicleLabels, cabins } from '@corsica/shared';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';
import { Action, Body, Page, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';

export default function SailingsScreen() {
  const { search, updateSearch, chooseSailing } = useReservation(); const c = useColors();
  const [sort, setSort] = useState<'time' | 'price'>('time');
  const sailings = demoSailings(search).sort((a, b) => sort === 'price' ? crossingPrice(a, search) - crossingPrice(b, search) : a.departureTime.localeCompare(b.departureTime));
  return <Page withHeader><Title title={`${search.departure} → ${search.arrival}`} subtitle={passengerLabel(search)} /><Body muted>{vehicleLabels[search.vehicle]} · traversées fictives</Body>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>{[-1,0,1,2,3].map(offset => { const date = new Date(`${search.date}T12:00:00`); date.setDate(date.getDate() + offset); const value = localDate(date); const past = value < localDate(new Date()); return <Pressable key={value} disabled={past} accessibilityRole="button" accessibilityState={{ selected: offset === 0, disabled: past }} onPress={() => updateSearch({ date: value })} style={{ minHeight: 64, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: offset === 0 ? c.primary : c.surface, justifyContent: 'center', opacity: past ? 0.3 : 1 }}><Text style={{ fontSize: 15, fontWeight: '600', color: offset === 0 ? c.onPrimary : c.ink }}>{formatDate(value, true)}</Text></Pressable>; })}</ScrollView>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Body style={{ fontWeight: '600' }}>{sailings.length} départs</Body><Pressable accessibilityRole="button" onPress={() => setSort(sort === 'time' ? 'price' : 'time')} style={{ minHeight: 48, justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 14, fontWeight: '600' }}>{sort === 'time' ? 'Trier par prix' : 'Trier par horaire'}</Text></Pressable></View>
    {sailings.map(sailing => <View key={sailing.id} style={{ backgroundColor: c.surface, borderRadius: 20, padding: 20, gap: 20 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}><Icon name="ferry" color={c.primary} /><Body style={{ fontWeight: '600' }}>{sailing.vesselName}</Body></View><Text style={{ color: c.secondary, fontSize: 13 }}>Nuit · démo</Text></View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 29, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{sailing.departureTime}</Text><Body muted>{sailing.departure}</Body></View><View style={{ alignItems: 'center', gap: 6 }}><Text style={{ color: c.secondary, fontSize: 12 }}>{sailing.duration}</Text><Icon name="arrow" color={c.secondary} /></View><View style={{ flex: 1, alignItems: 'flex-end', gap: 4 }}><Text style={{ color: c.ink, fontSize: 29, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{sailing.arrivalTime}</Text><Body muted>{sailing.arrival}</Body><Text style={{ color: c.secondary, fontSize: 12 }}>Le lendemain</Text></View></View>
      {search.wantsCabin && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}><Icon name="bed" size={18} color={c.primary} /><Text style={{ color: c.ink, fontSize: 14 }}>{search.accessible ? 'Cabines adaptées dans la démo' : 'Cabines de 4 couchages'} · plan 3D</Text></View>}
      <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 18, gap: 5 }}><Text style={{ color: c.ink, fontSize: 29, fontWeight: '700' }}>{formatPrice(crossingPrice(sailing, search))}</Text><Text style={{ color: c.secondary, fontSize: 13 }}>Pour votre billet · taxes incluses{search.wantsCabin ? ' · hors cabine' : ''}</Text></View>
      <Action title={search.wantsCabin ? 'Choisir ce départ et ma cabine' : 'Choisir ce départ'} onPress={() => { chooseSailing(sailing); router.push(search.wantsCabin ? '/cabins' : '/checkout'); }} />
    </View>)}
    <Body muted>Le Mega Regina est le navire de démonstration. Les horaires, affectations et tarifs ne sont pas ceux d’une offre commerciale.</Body>
  </Page>;
}

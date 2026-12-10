import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { arrivalDayOffset, boardingDayLabel, demoBoardingWindow, describeCabinTypes, type ReservationView } from '@corsica/shared';
import { Body, Surface } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useColors } from '../../theme';

/** Native presentation of the web boarding pass, using the same calendar rules. */
export function BoardingPass({ view }: { view: ReservationView }) {
  const c = useColors(); const { width, fontScale } = useWindowDimensions();
  const [peopleOpen, setPeopleOpen] = useState(false);
  const { reservation, sailing, cabins } = view;
  const stacked = width < 360 || fontScale > 1.2;
  const times = demoBoardingWindow(sailing);
  const nextDay = arrivalDayOffset(sailing);
  const adults = reservation.passengers.filter(person => person.kind === 'adult').length;
  const children = reservation.passengers.filter(person => person.kind === 'child').length;
  const babies = reservation.passengers.filter(person => person.kind === 'baby').length;
  const plural = (count: number, label: string) => `${count} ${label}${count > 1 ? 's' : ''}`;
  const people = [adults && plural(adults, 'adulte'), children && plural(children, 'enfant'), babies && plural(babies, 'bébé')].filter(Boolean).join(' · ');
  const cabinText = reservation.cabinCount === 0 ? 'Sans cabine' : cabins.length ? cabins.map(cabin => cabin.id).join(' · ') : `${reservation.cabinTypes?.length ? describeCabinTypes(reservation.cabinTypes) : plural(reservation.cabinCount, 'cabine')} · numéros à choisir`;
  const fact = (label: string, value: string, detail?: string) => <View style={{ width: stacked ? '100%' : '46%', flexGrow: stacked ? 0 : 1, flexShrink: 1, gap: 5 }}>
    <Text style={{ color: c.secondary, fontSize: 13 }}>{label}</Text><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{value}</Text>{!!detail && <Text style={{ color: c.secondary, fontSize: 15 }}>{detail}</Text>}
  </View>;
  const port = (label: string, name: string, time: string, day: number) => <View style={{ width: stacked ? '100%' : '40%', flexGrow: stacked ? 0 : 1, flexShrink: 1, gap: 5 }}>
    <Text style={{ color: c.secondary, fontSize: 13 }}>{label}</Text>
    <Text style={{ color: c.ink, fontSize: 21, fontWeight: '600' }}>{name}</Text>
    <Text style={{ color: c.ink, fontSize: 32, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{time}</Text>
    <Text style={{ color: c.secondary, fontSize: 15 }}>{boardingDayLabel(sailing.date, day)}{day ? ' · lendemain' : ''}</Text>
  </View>;
  return <Surface style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
    <View style={{ backgroundColor: c.accent, padding: 18, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="ferry" color={c.onAccent} /><Text accessibilityRole="header" style={{ color: c.onAccent, fontSize: 20, fontWeight: '700', flex: 1 }}>Carte d’embarquement</Text></View>
      <Text selectable style={{ color: c.onAccent, fontSize: 15 }}>Réf. {reservation.ref}</Text>
    </View>
    <View style={{ padding: 20, gap: 24 }}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', gap: 16, alignItems: stacked ? 'stretch' : 'flex-start' }}>
        {port('Départ', sailing.departure, sailing.departureTime, 0)}
        {!stacked && <View style={{ paddingTop: 64 }}><Icon name="arrow" color={c.secondary} size={20} /></View>}
        {port('Arrivée', sailing.arrival, sailing.arrivalTime, nextDay)}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
        {fact('Navire', sailing.vesselName)}
        {fact('Titulaire', reservation.holderName)}
        {fact('Passagers', plural(reservation.passengers.length, 'voyageur'), people)}
        {reservation.vehicle && fact('Véhicule', reservation.vehicle.label.replace(/^Voiture · /, ''), reservation.vehicle.plate)}
        {fact(reservation.cabinCount > 1 ? 'Cabines' : 'Cabine', cabinText, reservation.accessible ? 'Accès PMR' : undefined)}
      </View>
      <View>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: peopleOpen }} onPress={() => setPeopleOpen(!peopleOpen)} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="people" color={c.primary} size={20} /><Text style={{ color: c.primary, fontSize: 17, fontWeight: '600', flex: 1 }}>{peopleOpen ? 'Masquer les voyageurs' : 'Voir les voyageurs'}</Text><Icon name={peopleOpen ? 'up' : 'down'} color={c.primary} size={16} /></Pressable>
        {peopleOpen && <View style={{ gap: 8, paddingTop: 8 }}>{reservation.passengers.map((person, index) => <Body key={`${person.name}-${index}`}>{person.name}{person.kind === 'child' ? ' · enfant' : person.kind === 'baby' ? ' · bébé' : ''}</Body>)}</View>}
      </View>
      <View style={{ borderTopWidth: StyleSheet.hairlineWidth, borderColor: c.line, paddingTop: 20, flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <Icon name="qr" size={40} color={c.secondary} /><View style={{ flex: 1, gap: 5 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>Code d’embarquement indisponible</Text><Text style={{ color: c.secondary, fontSize: 15 }}>Présentez le billet officiel fourni par votre transporteur.</Text></View>
      </View>
    </View>
    <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.line, backgroundColor: c.background, padding: 20, gap: 16 }}>
      <View style={{ flexDirection: stacked ? 'column' : 'row', gap: 20 }}>
        {fact('Embarquement indicatif', times.opens, times.opensDayOffset ? boardingDayLabel(sailing.date, times.opensDayOffset) : undefined)}
        {fact('Fin indicative', times.closes, times.closesDayOffset ? boardingDayLabel(sailing.date, times.closesDayOffset) : undefined)}
      </View>
      <Body>Port de {sailing.departure} · {reservation.vehicle ? 'avec véhicule' : 'à pied'}</Body>
      <Text style={{ color: c.secondary, fontSize: 13 }}>Horaires de démonstration. Consultez votre billet officiel pour l’embarquement.</Text>
    </View>
  </Surface>;
}

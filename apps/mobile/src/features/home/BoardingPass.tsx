import React from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { arrivalDayOffset, boardingDayLabel, demoBoardingWindow, describeCabinTypes, type ReservationView } from '@corsica/shared';
import { Surface } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { ScanCode } from '../../components/ScanCode';
import { useColors } from '../../theme';

/** Same composition and decorative motif as the web pass, rendered natively. */
export function BoardingPass({ view }: { view: ReservationView }) {
  const c = useColors(); const { width, fontScale } = useWindowDimensions();
  const stacked = width < 360 || fontScale > 1.2;
  const { reservation, sailing, cabins } = view;
  const times = demoBoardingWindow(sailing);
  const nextDay = arrivalDayOffset(sailing);
  const plural = (count: number, label: string) => `${count} ${label}${count > 1 ? 's' : ''}`;
  const detail = (['adult', 'child', 'baby'] as const).map((kind, index) => {
    const count = reservation.passengers.filter(person => person.kind === kind).length;
    return count ? plural(count, ['adulte', 'enfant', 'bébé'][index]!) : '';
  }).filter(Boolean).join(' · ');
  const cabinText = reservation.cabinCount === 0 ? 'Sans cabine' : cabins.length ? cabins.map(cabin => cabin.id).join(' · ') : `${reservation.cabinTypes?.length ? describeCabinTypes(reservation.cabinTypes) : plural(reservation.cabinCount, 'cabine')} · numéros à choisir`;
  const fact = (label: string, value: string, extra?: string) => <View style={{ width: stacked ? '100%' : '46%', flexGrow: stacked ? 0 : 1, flexShrink: 1, gap: 4 }}>
    <Text style={{ color: c.secondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>{label}</Text><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{value}</Text>{!!extra && <Text style={{ color: c.secondary, fontSize: 14 }}>{extra}</Text>}
  </View>;
  const port = (name: string, time: string, day: number, arrival = false) => <View style={{ width: stacked ? '100%' : '38%', flexGrow: stacked ? 0 : 1, flexShrink: 1, gap: 5, alignItems: arrival && !stacked ? 'flex-end' : 'flex-start' }}>
    <Text style={{ color: c.ink, fontSize: 27, fontWeight: '800', textTransform: 'uppercase', textAlign: arrival && !stacked ? 'right' : 'left' }}>{name}</Text>
    <Text style={{ color: c.ink, fontSize: 22, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{time}</Text>
    <Text style={{ color: c.secondary, fontSize: 14, textAlign: arrival && !stacked ? 'right' : 'left' }}>{boardingDayLabel(sailing.date, day)}</Text>
  </View>;
  return <Surface style={{ padding: 0, gap: 0, overflow: 'hidden' }}>
    <View style={{ padding: 18, gap: 20 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <View style={{ backgroundColor: c.accent, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 6 }}><Text accessibilityRole="header" style={{ color: c.onAccent, fontSize: 13, fontWeight: '800', textTransform: 'uppercase' }}>Carte d’embarquement</Text></View>
        <Text selectable style={{ color: c.secondary, fontSize: 13 }}>Réf. <Text style={{ color: c.ink, fontWeight: '700' }}>{reservation.ref}</Text></Text>
      </View>
      <View style={{ borderBottomWidth: 1, borderStyle: 'dashed', borderColor: c.line, paddingBottom: 18 }}>
        <ScanCode seed={reservation.ref} reference={reservation.ref} title="Code d’identification" stacked={stacked}
          detail={reservation.cabinCount ? 'Présentez ce code à l’embarquement. Il permet aussi d’ouvrir votre cabine connectée.' : 'Présentez ce code à l’embarquement.'} />
      </View>
      <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'stretch' : 'center', gap: 10 }}>
        {port(sailing.departure, sailing.departureTime, 0)}
        {!stacked && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1, minWidth: 28 }}><View style={{ flex: 1, borderTopWidth: 1, borderColor: c.secondary, borderStyle: 'dashed' }} /><Icon name="ferry" color={c.ink} size={20} /><View style={{ flex: 1, borderTopWidth: 1, borderColor: c.secondary, borderStyle: 'dashed' }} /></View>}
        {port(sailing.arrival, sailing.arrivalTime, nextDay, true)}
      </View>
      <View style={{ borderTopWidth: 1, borderStyle: 'dashed', borderColor: c.line, paddingTop: 18, flexDirection: 'row', flexWrap: 'wrap', gap: 16 }}>
        {fact('Navire', sailing.vesselName)}{fact('Titulaire', reservation.holderName)}
        {fact('Passagers', plural(reservation.passengers.length, 'voyageur'), detail)}
        {reservation.vehicle && fact('Véhicule', reservation.vehicle.label.replace(/^Voiture · /, ''), reservation.vehicle.plate)}
        {fact(reservation.cabinCount > 1 ? 'Cabines' : 'Cabine', cabinText, reservation.accessible ? 'Accès PMR' : undefined)}
      </View>
      <View accessibilityLabel="Voyageurs" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {reservation.passengers.map((person, index) => <View key={`${person.name}-${index}`} style={{ backgroundColor: c.background, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14 }}><Text style={{ color: c.ink, fontSize: 13, fontWeight: '500' }}>{person.name}{person.kind === 'child' ? ' · enfant' : person.kind === 'baby' ? ' · bébé' : ''}</Text></View>)}
      </View>
    </View>
    <View style={{ backgroundColor: '#252B6A', padding: 18, gap: 18 }}>
      <View style={{ position: 'absolute', top: -10, left: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: c.background }} /><View style={{ position: 'absolute', top: -10, right: -10, width: 20, height: 20, borderRadius: 10, backgroundColor: c.background }} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 20 }}>
        {[['Embarquement', times.opens, times.opensDayOffset], ['Fin d’embarquement', times.closes, times.closesDayOffset]].map(([label, time, offset]) => <View key={String(label)} style={{ gap: 5, flexGrow: 1 }}><Text style={{ color: '#C9CDEB', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>{label}</Text><Text style={{ color: '#FFED00', fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{time}</Text>{!!offset && <Text style={{ color: '#FFFFFF', fontSize: 13 }}>{boardingDayLabel(sailing.date, Number(offset))}</Text>}</View>)}
      </View>
      <View style={{ gap: 4 }}><Text style={{ color: '#C9CDEB', fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>{reservation.vehicle ? 'Avec véhicule' : 'À pied'}</Text><Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '600' }}>Port de {sailing.departure}</Text></View>
      <Text style={{ color: '#C9CDEB', fontSize: 12 }}>Horaires indicatifs de démonstration.</Text>
    </View>
  </Surface>;
}

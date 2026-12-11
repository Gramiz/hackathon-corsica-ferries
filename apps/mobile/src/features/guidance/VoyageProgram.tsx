import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { boardingDayLabel, voyageEventDate, voyageSchedule, type ReservationView } from '@corsica/shared';
import { useColors } from '../../theme';
import { Icon } from '../../components/Icon';

/** Ce qui va se passer : le prochain moment sur la carte, tout le programme en la dépliant. */
export function VoyageProgram({ view, open, onOpenChange, maxListHeight }: { view: ReservationView; open: boolean; onOpenChange: (open: boolean) => void; maxListHeight: number }) {
  const c = useColors(); const { fontScale } = useWindowDimensions();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 30_000); return () => clearInterval(timer); }, []);
  const { sailing, reservation } = view;
  const events = voyageSchedule(sailing, reservation.cabinCount > 0);
  const next = events.find(event => voyageEventDate(sailing, event).getTime() > now);
  const day = (at: number) => boardingDayLabel(sailing.date, Math.floor(at / 1440));
  return <View style={{ alignSelf: 'stretch', borderRadius: 18, backgroundColor: c.surface, overflow: 'hidden', shadowColor: '#0A153D', shadowOpacity: .12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } }}>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }}
      accessibilityLabel={next ? `Prochain moment : ${next.title}, ${day(next.at)} à ${next.time}. Afficher le programme` : 'Traversée terminée. Afficher le programme'}
      onPress={() => onOpenChange(!open)} style={({ pressed }) => ({ minHeight: 52, paddingVertical: 8, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? .65 : 1 })}>
      <Icon name="clock" color={c.primary} size={20} />
      {next && <Text style={{ flexShrink: 0, color: c.ink, fontSize: 18, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{next.time}</Text>}
      <View style={{ flex: 1, gap: 1 }}>
        <Text numberOfLines={1} style={{ color: c.secondary, fontSize: 12 }}>{next ? `Prochain · ${day(next.at)}` : 'Programme'}</Text>
        <Text numberOfLines={1} style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>{next ? next.title : 'Traversée terminée'}</Text>
      </View>
      <Icon name={open ? 'up' : 'down'} color={c.secondary} size={14} />
    </Pressable>
    {open && <ScrollView style={{ maxHeight: maxListHeight }} contentContainerStyle={{ paddingHorizontal: 6, paddingBottom: 10 }} bounces={false}>
      {events.map((event, index) => {
        const active = event === next; const past = !active && voyageEventDate(sailing, event).getTime() <= now;
        const newDay = index === 0 || Math.floor(event.at / 1440) !== Math.floor(events[index - 1]!.at / 1440);
        return <View key={event.id}>
          {newDay && <Text style={{ color: c.secondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase', paddingHorizontal: 8, paddingTop: 8, paddingBottom: 2 }}>{day(event.at)}</Text>}
          <View accessible style={{ minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 6, borderRadius: 12, backgroundColor: active ? c.accent : 'transparent', opacity: past ? .45 : 1 }}>
            <Text numberOfLines={1} style={{ minWidth: Math.ceil(52 * fontScale), flexShrink: 0, color: active ? c.onAccent : c.ink, fontSize: 15, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{event.time}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: active ? c.onAccent : c.ink, fontSize: 14, fontWeight: '600' }}>{event.title}</Text>
              {!!event.detail && <Text style={{ color: active ? c.onAccent : c.secondary, fontSize: 12 }}>{event.detail}</Text>}
            </View>
          </View>
        </View>;
      })}
      <Text style={{ color: c.secondary, fontSize: 11, paddingHorizontal: 8, paddingTop: 8 }}>Horaires indicatifs, à confirmer à bord.</Text>
    </ScrollView>}
  </View>;
}

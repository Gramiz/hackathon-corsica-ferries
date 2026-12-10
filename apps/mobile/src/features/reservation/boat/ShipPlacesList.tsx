import React, { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { shipDecks } from '@corsica/shared';
import { Icon, type IconName } from '../../../components/Icon';
import { useColors } from '../../../theme';
import { poiCategories, poiColor, shipPois, type PoiCategory } from './ship-pois';

export const poiIcon: Record<PoiCategory, IconName> = { food: 'food', lounge: 'lounge', services: 'info', access: 'layers', exit: 'exit', pets: 'pets' };
export function ShipPlacesList({ onChoose }: { onChoose: (id: string) => void }) {
  const c = useColors(); const [category, setCategory] = useState<PoiCategory>('food');
  const places = shipPois.filter(poi => poi.category === category);
  return <>
    <Text style={{ color: c.secondary, fontSize: 14 }}>Choisissez un lieu pour afficher son pont et le situer sur le bateau.</Text>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {poiCategories.map(item => <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === category }} onPress={() => setCategory(item.id)} style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: 14, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: item.id === category ? c.accent : c.surface, opacity: pressed ? .6 : 1 })}>
        <Icon name={poiIcon[item.id]} size={18} color={item.id === category ? c.onAccent : c.ink} /><Text style={{ color: item.id === category ? c.onAccent : c.ink, fontSize: 14, fontWeight: '600' }}>{item.label}</Text>
      </Pressable>)}
    </ScrollView>
    {shipDecks.filter(deck => places.some(poi => poi.deck === deck.id)).map(deck => <View key={deck.id} style={{ gap: 4 }}>
      <Text accessibilityRole="header" style={{ color: c.secondary, fontSize: 14, fontWeight: '600', paddingTop: 12, paddingBottom: 4 }}>Pont {deck.id} · {deck.label}</Text>
      {places.filter(poi => poi.deck === deck.id).map(poi => <Pressable key={poi.id} accessibilityRole="button" accessibilityLabel={`${poi.label}, pont ${poi.deck}, situer sur le bateau`} onPress={() => onChoose(poi.id)} style={({ pressed }) => ({ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderBottomWidth: .5, borderColor: c.line, opacity: pressed ? .6 : 1 })}>
        <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: poiColor(poi.category), alignItems: 'center', justifyContent: 'center' }}><Icon name={poiIcon[poi.category]} size={19} color="#FFFFFF" /></View>
        <Text style={{ color: c.ink, fontSize: 17, flex: 1 }}>{poi.label}</Text><Icon name="chevron" size={16} color={c.secondary} />
      </Pressable>)}
    </View>)}
    <Text style={{ color: c.secondary, fontSize: 12, lineHeight: 18 }}>Repères issus du plan public de 2022. Les positions et volumes sont schématiques ; les accès actuels restent à confirmer à bord.</Text>
  </>;
}

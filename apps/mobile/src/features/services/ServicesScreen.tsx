import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { poiCategories, shipPois } from '@corsica/shared';
import { Page, Body, Section, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useColors } from '../../theme';
import { useNativeMap } from '../../lib/native-map-context';

export default function ServicesScreen() {
  const c = useColors(); const map = useNativeMap(); const [query, setQuery] = useState('');
  const categories = poiCategories.filter(category => !['access', 'exit'].includes(category.id));
  const places = shipPois.filter(poi => !['access', 'exit'].includes(poi.category) && poi.label.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')));
  return <Page>
    <Title title="Services" subtitle="À découvrir pendant votre traversée" />
    <TextInput accessibilityLabel="Rechercher un service" value={query} onChangeText={setQuery} placeholder="Restaurant, boutique, enfants…" placeholderTextColor={c.secondary} autoCorrect={false} returnKeyType="search" style={{ minHeight: 52, padding: 14, backgroundColor: c.surface, color: c.ink, borderRadius: 12, fontSize: 17 }} />
    {categories.map(category => {
      const items = places.filter(place => place.category === category.id); if (!items.length) return null;
      return <Section key={category.id} title={category.label}><View style={{ backgroundColor: c.surface, borderRadius: 16, overflow: 'hidden' }}>{items.map((poi, index) => <View key={poi.id} style={{ padding: 16, gap: 12, borderTopWidth: index ? StyleSheet.hairlineWidth : 0, borderColor: c.line }}>
        <Pressable accessibilityRole="button" accessibilityHint="Afficher le détail du lieu" onPress={() => router.push({ pathname: '/map-options', params: { mode: 'place', id: poi.id } })} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name={poi.category === 'food' ? 'food' : poi.category === 'lounge' ? 'lounge' : poi.category === 'pets' ? 'pets' : 'info'} color={c.primary} />
          <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{poi.label}</Text><Text style={{ color: c.secondary, fontSize: 15 }}>Pont {poi.deck}</Text></View><Icon name="chevron" color={c.secondary} size={16} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`Me guider vers ${poi.label}`} onPress={() => { map.chooseTarget({ kind: 'poi', id: poi.id }); router.navigate('/'); }} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: 8 }}><Text style={{ color: c.primary, fontSize: 17, fontWeight: '600' }}>M’y rendre</Text></Pressable>
      </View>)}</View></Section>;
    })}
    {!places.length && <Body muted>Aucun service trouvé. Essayez un autre nom.</Body>}
    <Body muted>Emplacements de démonstration. Les horaires et ouvertures sont à confirmer auprès de l’équipage.</Body>
  </Page>;
}

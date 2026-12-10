import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { onboardServices, poiCategories, shipPois } from '@corsica/shared';
import { Page, Action, Body, Section, Surface, Title } from '../../components/ui';
import { useTrip } from '../../lib/trip-context';
import { Icon } from '../../components/Icon';
import { useColors } from '../../theme';

export default function ServicesScreen() {
  const c = useColors(); const [query, setQuery] = useState('');
  const trip = useTrip();
  const booked = onboardServices.filter(service => (trip.view?.services?.[service.id] ?? 0) > 0);
  const categories = poiCategories.filter(category => !['access', 'exit'].includes(category.id));
  const places = shipPois.filter(poi => !['access', 'exit'].includes(poi.category) && poi.label.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')));
  return <Page>
    <Title title="Services" subtitle="Vos prestations et les lieux à bord" />
    <Section title="Mes services enregistrés">
      {!trip.view ? <Body muted>{trip.error || 'Chargement de vos services…'}</Body> : <>
        {(trip.error || trip.cached) && <Body muted>Dernières prestations mémorisées. Actualisez pour vérifier vos choix.</Body>}
        {booked.length > 0 ? <Surface style={{ gap: 0 }}>{booked.map((service, index) => <Pressable key={service.id} accessibilityRole="button" onPress={() => router.push({ pathname: '/map-options', params: { mode: 'service', id: service.id } })} style={({ pressed }) => ({ minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, borderTopWidth: index ? StyleSheet.hairlineWidth : 0, borderColor: c.line, opacity: pressed ? .65 : 1 })}>
          <Icon name={service.category === 'wifi' ? 'wifi' : 'food'} color={c.primary} /><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{service.name}</Text><Body muted>Quantité : {trip.view!.services![service.id]}</Body></View><Icon name="chevron" color={c.secondary} size={16} />
        </Pressable>)}</Surface> : <Body muted>{trip.view.services == null ? 'Aucune prestation synchronisée pour ce billet. Vos choix web apparaîtront après synchronisation de votre enregistrement.' : 'Aucun repas ni pack wifi ajouté à votre voyage.'}</Body>}
      </>}
      <Action title="Actualiser mes services" secondary onPress={() => void trip.refresh()} />
    </Section>
    <Section title="Découvrir le navire"><Body muted>Restaurants, salons et services accessibles à bord.</Body></Section>
    <TextInput accessibilityLabel="Rechercher un service" value={query} onChangeText={setQuery} placeholder="Restaurant, boutique, enfants…" placeholderTextColor={c.secondary} autoCorrect={false} returnKeyType="search" style={{ minHeight: 52, padding: 14, backgroundColor: c.surface, color: c.ink, borderRadius: 12, fontSize: 17 }} />
    {categories.map(category => {
      const items = places.filter(place => place.category === category.id); if (!items.length) return null;
      return <Section key={category.id} title={category.label}><View style={{ backgroundColor: c.surface, borderRadius: 16, overflow: 'hidden' }}>{items.map((poi, index) => <View key={poi.id} style={{ padding: 16, gap: 12, borderTopWidth: index ? StyleSheet.hairlineWidth : 0, borderColor: c.line }}>
        <Pressable accessibilityRole="button" accessibilityHint="Afficher le détail du lieu" onPress={() => router.push({ pathname: '/map-options', params: { mode: 'place', id: poi.id } })} style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Icon name={poi.category === 'food' ? 'food' : poi.category === 'lounge' ? 'lounge' : poi.category === 'pets' ? 'pets' : 'info'} color={c.primary} />
          <View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{poi.label}</Text><Text style={{ color: c.secondary, fontSize: 15 }}>Pont {poi.deck}</Text></View><Icon name="chevron" color={c.secondary} size={16} />
        </Pressable>
      </View>)}</View></Section>;
    })}
    {!places.length && <Body muted>Aucun service trouvé. Essayez un autre nom.</Body>}
    <Body muted>Emplacements de démonstration. Les horaires et ouvertures sont à confirmer auprès de l’équipage.</Body>
  </Page>;
}

import React, { useEffect, useState } from 'react';
import { TextInput, Share } from 'react-native';
import { router } from 'expo-router';
import { useBoat } from '../../lib/boat-context';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
export default function GroupScreen() {
  const { group, setGroup, state } = useBoat(); const { sailing } = useReservation();
  const [code, setCode] = useState(group); const c = useColors();
  useEffect(() => { setCode(group); }, [group]);
  const valid = /^[A-Z0-9]{4,12}$/.test(code);
  return <Page><Title title="Voyager ensemble" subtitle="Vos proches, sur le même pont." /><Surface><Body>Votre code de groupe</Body><Body style={{ fontSize: 28, fontWeight: '700', letterSpacing: 2 }}>{group}</Body><Body muted>Les participants utilisant ce code retrouvent les mêmes réservations dans cette démonstration. Utilisez uniquement des données de test.</Body><Action title="Partager le code" onPress={() => void Share.share({ message: `Retrouve notre groupe ${group} dans Corsica Ferries (démonstration).` })} /></Surface><Section title="Rejoindre un autre groupe"><TextInput accessibilityLabel="Code du groupe, 4 à 12 lettres ou chiffres" autoCapitalize="characters" autoCorrect={false} maxLength={12} value={code} onChangeText={value => setCode(value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} placeholder="Exemple : FAMILLE" placeholderTextColor={c.secondary} style={{ minHeight: 52, padding: 14, borderRadius: 10, backgroundColor: c.surface, color: c.ink, fontSize: 18 }} /><Action title="Rejoindre ce groupe" disabled={!valid || code === group} onPress={() => setGroup(code)} secondary /></Section><Section title="Des cabines proches"><Body muted>Depuis le bateau 3D, demandez une proposition de cabines proches pour votre billet. Les autres titulaires conservent leurs propres réservations.</Body><Action title={sailing ? 'Retrouver le bateau 3D' : 'Choisir une traversée'} onPress={() => sailing ? router.push('/cabins') : router.navigate('/')} /></Section><Body muted>{state?.bookings.flatMap(b => b.cabinIds).length ?? 0} cabine(s) réservée(s) pour ce groupe.</Body></Page>;
}

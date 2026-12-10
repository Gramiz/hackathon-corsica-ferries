import React from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { findParkingSpot } from '@corsica/shared';

// Application native : l'enregistrement de la place se fait sur la version web (lien du QR code).
export default function ParkingScreen() {
  const { place } = useLocalSearchParams<{ place?: string }>();
  const spot = place ? findParkingSpot(place) : null;
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
    <Text style={{ fontSize: 20, fontWeight: '800', textAlign: 'center' }}>{spot ? `Place ${spot.id}` : 'Place introuvable'}</Text>
    <Text style={{ marginTop: 8, textAlign: 'center' }}>Ouvrez ce QR code depuis le site Corsica Ferries pour enregistrer votre place.</Text>
  </View>;
}

import React from 'react';
import { router } from 'expo-router';
import { Text, View, Pressable } from 'react-native';

/** Version application : message simple (la page complète est sur le site web). */
export default function CheckedInScreen() {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 }}>
    <Text style={{ fontSize: 26, fontWeight: '800', color: '#252B6A', textAlign: 'center' }}>Vous êtes enregistré</Text>
    <Text style={{ fontSize: 15, color: '#5A6190', textAlign: 'center' }}>Votre session est terminée. Bon voyage !</Text>
    <Pressable accessibilityRole="button" onPress={() => router.replace('/')} style={{ backgroundColor: '#FFED00', borderRadius: 10, paddingHorizontal: 22, paddingVertical: 14 }}>
      <Text style={{ fontWeight: '800', color: '#252B6A' }}>Revenir à l’accueil</Text>
    </Pressable>
  </View>;
}

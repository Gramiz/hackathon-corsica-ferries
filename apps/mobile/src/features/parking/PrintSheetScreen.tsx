import React from 'react';
import { Text, View } from 'react-native';

// La feuille de QR codes s'imprime depuis la version web.
export default function PrintSheetScreen() {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}><Text>Ouvrez /reperes/imprimer sur le site web pour imprimer les QR codes.</Text></View>;
}

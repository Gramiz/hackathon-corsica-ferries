import React from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';
import { formatPrice, type Cabin } from '@corsica/shared';
import { useColors } from '../../theme';
import { Icon } from '../../components/Icon';
import { Action, Body } from '../../components/ui';
import { RoundButton } from './components';

export function CabinList({ cabins,occupied,compatible,selected,top,bottom,onInspect,onToggle }: {
  cabins: Cabin[]; occupied: Set<string>; compatible: Set<string>; selected: string[];
  top: number; bottom: number; onInspect: (id: string) => void; onToggle: (id: string) => void;
}) {
  const c = useColors();
  return <FlatList data={cabins} keyExtractor={item => item.id} contentContainerStyle={{ paddingTop: top,paddingBottom: bottom,paddingHorizontal: 20,gap: 10 }} ListEmptyComponent={<Body>Les cabines sont réparties sur les ponts 4, 5 et 6.</Body>} renderItem={({ item }) => {
    const taken = occupied.has(item.id); const matches = compatible.has(item.id); const checked = selected.includes(item.id);
    return <View style={{ backgroundColor: checked ? c.accent : c.surface,borderRadius: 14,padding: 16,flexDirection: 'row',gap: 12,alignItems: 'center' }}>
      <Pressable onPress={() => onInspect(item.id)} accessibilityRole="button" accessibilityLabel={`Détails de la cabine ${item.id}, pont ${item.deck}, ${taken ? 'prise' : formatPrice(item.priceCents)}`} style={{ flex: 1,minHeight: 48,gap: 6,justifyContent: 'center' }}>
        <Text style={{ color: checked ? c.onAccent : c.ink,fontSize: 18,fontWeight: '700' }}>Cabine {item.id} · {formatPrice(item.priceCents)}</Text>
        <Text style={{ color: checked ? c.onAccent : c.secondary,fontSize: 14 }}>{item.capacity} couchages · {item.window ? 'Hublot' : 'Intérieure'}{item.accessible ? ' · Adaptée (démo)' : ''}</Text>
        <Text style={{ color: checked ? c.onAccent : taken ? c.danger : c.secondary,fontSize: 13 }}>{taken ? 'Déjà prise' : !matches ? 'Hors préférences' : checked ? 'Sélectionnée' : 'Disponible'}</Text>
      </Pressable>
      <Pressable onPress={() => onToggle(item.id)} disabled={taken || !matches} accessibilityRole="checkbox" accessibilityLabel={`Cabine ${item.id}`} accessibilityState={{ checked,disabled: taken || !matches }} style={{ minWidth: 48,minHeight: 48,justifyContent: 'center',alignItems: 'center',opacity: taken || !matches ? .4 : 1 }}><Icon name={checked ? 'check' : taken ? 'close' : 'plus'} color={checked ? c.onAccent : c.primary} /></Pressable>
    </View>;
  }} />;
}

export function CabinDetails({ cabin,selected,taken,compatible,selectedCabins,total,enough,ready,needsAdapted,bottom,desktop=false,onClose,onToggle,onInspect,onGroup,onContinue,onLayout }: {
  cabin: Cabin; selected: boolean; taken: boolean; compatible: boolean; selectedCabins: Cabin[];
  total: number; enough: boolean; ready: boolean; needsAdapted: boolean; bottom: number;
  desktop?: boolean;
  onClose: () => void; onToggle: () => void; onInspect: (id: string) => void; onGroup: () => void;
  onContinue: () => void; onLayout: (event: LayoutChangeEvent) => void;
}) {
  const c = useColors();
  return <View onLayout={onLayout} style={{ maxHeight: desktop ? '88%' : '54%',position: 'absolute',bottom: desktop ? 24 : 0,left: desktop ? undefined : 0,right: desktop ? 24 : 0,width: desktop ? 380 : undefined,backgroundColor: c.surface,borderRadius: desktop ? 16 : undefined,borderTopLeftRadius: desktop ? 16 : 24,borderTopRightRadius: desktop ? 16 : 24,paddingBottom: bottom }}>
    <View style={{ paddingHorizontal: 22,paddingTop: 16,paddingBottom: 8,flexDirection: 'row',alignItems: 'center',gap: 10 }}>
      <View style={{ flex: 1,gap: 4 }}><Text accessibilityRole="header" style={{ color: c.ink,fontSize: 23,fontWeight: '700' }}>Cabine {cabin.id}</Text><Text style={{ color: c.secondary,fontSize: 14 }}>Pont {cabin.deck} · {cabin.capacity} couchages · {cabin.window ? 'Hublot' : 'Intérieure'}</Text></View><RoundButton icon="close" label="Fermer la fiche de cabine" onPress={onClose} />
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 22,paddingBottom: 8,gap: 12 }}>
      <View style={{ flexDirection: 'row',alignItems: 'center',gap: 12 }}><Icon name={selected ? 'check' : taken ? 'close' : compatible ? 'bed' : 'filter'} color={taken ? c.danger : c.primary} /><Text style={{ color: c.secondary,fontSize: 14,flex: 1 }}>{taken ? 'Prise sur cette traversée' : !compatible ? 'Hors de vos préférences' : selected ? 'Dans votre sélection' : 'Disponible'}</Text><Text style={{ color: c.ink,fontSize: 23,fontWeight: '700' }}>{formatPrice(cabin.priceCents)}</Text></View>
      <Action secondary={selected} title={selected ? 'Retirer cette cabine' : 'Ajouter à ma sélection'} onPress={onToggle} disabled={!selected && (taken || !compatible || selectedCabins.length>=4)} />
      {selectedCabins.length>0 && <View style={{ gap: 8 }}><Text style={{ color: c.secondary,fontSize: 13 }}>Votre sélection · {selectedCabins.length} cabine{selectedCabins.length>1?'s':''}</Text><View style={{ flexDirection: 'row',flexWrap: 'wrap',gap: 8 }}>{selectedCabins.map(item => <Pressable key={item.id} onPress={() => onInspect(item.id)} accessibilityRole="button" accessibilityLabel={`Voir la cabine sélectionnée ${item.id}`} style={{ minHeight: 44,paddingHorizontal: 12,justifyContent: 'center',borderRadius: 10,backgroundColor: c.accent }}><Text style={{ color: c.onAccent,fontSize: 15,fontWeight: '600' }}>{item.id}</Text></Pressable>)}</View></View>}
      {needsAdapted && <Text style={{ color: c.danger,fontSize: 14 }}>Ajoutez au moins une cabine adaptée à votre réservation.</Text>}
      {!!selectedCabins.length && !enough && !needsAdapted && <Text style={{ color: c.secondary,fontSize: 14 }}>Ajoutez une cabine pour accueillir tous les voyageurs.</Text>}
      <Pressable accessibilityRole="button" onPress={onGroup} style={{ minHeight: 48,flexDirection: 'row',gap: 8,alignItems: 'center' }}><Icon name="people" size={19} color={c.primary} /><Text style={{ color: c.primary,fontSize: 15,fontWeight: '600',flex: 1 }}>Trouver des cabines proches</Text><Icon name="chevron" size={15} color={c.primary} /></Pressable>
      <Text style={{ color: c.secondary,fontSize: 12,lineHeight: 17 }}>Plan, capacité, équipements et prix de démonstration.</Text>
    </ScrollView>
    <View style={{ paddingHorizontal: 22,paddingTop: 10,borderTopWidth: StyleSheet.hairlineWidth,borderColor: c.line }}><Action title={`Continuer · ${formatPrice(total)}`} disabled={!ready || !enough || !selectedCabins.length} onPress={onContinue} /></View>
  </View>;
}

import React from 'react';
import { Pressable, Text } from 'react-native';
import { type ShipDeckId } from '@corsica/shared';
import { useColors } from '../theme';
import { Icon } from './Icon';

/** The current deck stays readable without opening its picker. */
export function DeckButton({ deck, onPress }: { deck: ShipDeckId; onPress: () => void }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={`Pont ${deck}. Changer de pont`} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 52, borderRadius: 26, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.surface, opacity: pressed ? .65 : 1 })}>
    <Icon name="layers" color={c.ink} size={20} /><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600', flexShrink: 1 }}>Pont {deck}</Text><Icon name="down" color={c.secondary} size={14} />
  </Pressable>;
}

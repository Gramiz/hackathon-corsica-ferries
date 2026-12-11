import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, ScrollView, Text, View } from 'react-native';
import { shipDecks, type ShipDeckId } from '@corsica/shared';
import { useColors } from '../theme';
import { Icon } from './Icon';

const ROW = 46;
const HEADER = 52;
// Le pont le plus haut du navire en haut de la liste, les garages en bas.
const decks = [...shipDecks].reverse();

/**
 * Un seul bouton qui se déplie vers le haut avec tous les ponts : on voit où l'on est,
 * on touche le pont voulu, il se referme. Le parent pose le voile qui ferme au toucher à côté.
 */
export function DeckPicker({ deck, open, onOpenChange, onChange, maxListHeight }: {
  deck: ShipDeckId; open: boolean; onOpenChange: (open: boolean) => void;
  onChange: (deck: ShipDeckId) => void; maxListHeight: number;
}) {
  const c = useColors();
  const progress = useRef(new Animated.Value(0)).current;
  // La liste reste montée le temps de l'animation de repli.
  const [mounted, setMounted] = useState(open);
  const listHeight = Math.max(ROW * 3, Math.min(decks.length * ROW + 8, maxListHeight));
  useEffect(() => {
    let active = true; let animation: Animated.CompositeAnimation | null = null;
    if (open) setMounted(true);
    void AccessibilityInfo.isReduceMotionEnabled().then(reduce => {
      if (!active) return;
      animation = Animated.timing(progress, { toValue: open ? 1 : 0, duration: reduce ? 0 : 220, useNativeDriver: false });
      animation.start(({ finished }) => { if (finished && !open) setMounted(false); });
    });
    return () => { active = false; animation?.stop(); };
  }, [open, progress]);
  const selected = decks.findIndex(item => item.id === deck);
  return <Animated.View style={{ alignSelf: 'flex-start', overflow: 'hidden', borderRadius: HEADER / 2, backgroundColor: c.surface,
    width: progress.interpolate({ inputRange: [0, 1], outputRange: [150, 270] }),
    shadowColor: '#0A153D', shadowOpacity: open ? .18 : 0, shadowRadius: 14, shadowOffset: { width: 0, height: 6 } }}>
    {mounted && <Animated.View style={{ height: progress.interpolate({ inputRange: [0, 1], outputRange: [0, listHeight] }), opacity: progress, overflow: 'hidden' }}>
      <ScrollView style={{ height: listHeight }} contentContainerStyle={{ padding: 4 }} bounces={false}
        contentOffset={{ x: 0, y: Math.max(0, Math.min((selected + 1) * ROW + 8 - listHeight, selected * ROW)) }}>
        {decks.map(item => {
          const active = item.id === deck;
          return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: active }} accessibilityLabel={`Pont ${item.id}, ${item.label}`}
            onPress={() => { onChange(item.id); onOpenChange(false); }}
            style={({ pressed }) => ({ height: ROW, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: ROW / 2, backgroundColor: active ? c.accent : 'transparent', opacity: pressed ? .6 : 1 })}>
            <Text style={{ width: 28, textAlign: 'center', color: active ? c.onAccent : c.ink, fontSize: 17, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{item.id}</Text>
            <Text numberOfLines={1} style={{ flex: 1, color: active ? c.onAccent : c.secondary, fontSize: 14, fontWeight: active ? '700' : '500' }}>{item.label}</Text>
          </Pressable>;
        })}
      </ScrollView>
      <View style={{ height: 1, marginHorizontal: 14, backgroundColor: c.line }} />
    </Animated.View>}
    <Pressable accessibilityRole="button" accessibilityLabel={open ? 'Replier la liste des ponts' : `Pont ${deck}. Changer de pont`} accessibilityState={{ expanded: open }}
      onPress={() => onOpenChange(!open)}
      style={({ pressed }) => ({ height: HEADER, paddingHorizontal: 18, flexDirection: 'row', alignItems: 'center', gap: 10, opacity: pressed ? .65 : 1 })}>
      <Icon name="layers" color={c.ink} size={20} />
      <Text numberOfLines={1} style={{ flex: 1, color: c.ink, fontSize: 17, fontWeight: '600' }}>Pont {deck}</Text>
      <Icon name={open ? 'down' : 'up'} color={c.secondary} size={14} />
    </Pressable>
  </Animated.View>;
}

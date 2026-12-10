import React from 'react';
import { Link,Slot,usePathname } from 'expo-router';
import { Pressable,Text,View,useWindowDimensions } from 'react-native';
import { useColors } from '../../theme';
import { Icon } from '../../components/Icon';

export default function WebNavigation() {
  const c=useColors(); const path=usePathname(); const { width }=useWindowDimensions();
  return <View style={{ flex: 1,backgroundColor: c.background }}>
    <View style={{ backgroundColor: c.surface,borderBottomWidth: 1,borderColor: c.line,paddingHorizontal: width>900 ? 36 : 16,paddingVertical: 12,gap: 8 }}>
      <View style={{ flexDirection: 'row',alignItems: 'center',justifyContent: 'space-between',gap: 16,flexWrap: 'wrap' }}>
        <Link href="/" asChild><Pressable accessibilityRole="link" style={{ minHeight: 44,flexDirection: 'row',gap: 10,alignItems: 'center' }}><Icon name="ferry" color={c.primary} size={26} /><Text style={{ color: c.ink,fontSize: 21,fontWeight: '700' }}>Corsica Ferries</Text></Pressable></Link>
        <View accessibilityRole="navigation" style={{ flexDirection: 'row',flexWrap: 'wrap',gap: width>900 ? 20 : 6 }}>
          {[{ href: '/' as const,label: 'Mes cabines' },{ href: '/trip' as const,label: 'Mes voyages' },{ href: '/group' as const,label: 'Mon groupe' },{ href: '/account' as const,label: 'Compte' }].map(item => <Link key={item.href} href={item.href} asChild><Pressable accessibilityRole="link" accessibilityState={{ selected: path===item.href }} style={({ pressed }) => ({ minHeight: 44,paddingHorizontal: 10,justifyContent: 'center',opacity: pressed ? .6 : 1 })}><Text style={{ color: path===item.href ? c.primary : c.secondary,fontSize: 15,fontWeight: path===item.href ? '700' : '500' }}>{item.label}</Text></Pressable></Link>)}
        </View>
      </View>
    </View>
    <Slot />
  </View>;
}

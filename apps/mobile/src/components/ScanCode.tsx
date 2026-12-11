import React, { useMemo, useState } from 'react';
import { Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Svg, { G, Rect } from 'react-native-svg';
import { decorativeBoardingCells } from '@corsica/shared';
import { useColors } from '../theme';
import { useMaxBrightness } from '../lib/native-feedback';

/** Code à faire scanner : un toucher l'affiche en grand, écran au maximum. */
export function ScanCode({ seed, title, detail, reference, stacked = false }: { seed: string; title: string; detail: string; reference: string; stacked?: boolean }) {
  const c = useColors(); const { width } = useWindowDimensions();
  const [open, setOpen] = useState(false);
  useMaxBrightness(open);
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${title}. Afficher le QR code en grand`} onPress={() => setOpen(true)}
      style={({ pressed }) => ({ flexDirection: stacked ? 'column' : 'row', alignItems: stacked ? 'flex-start' : 'center', gap: 16, opacity: pressed ? .65 : 1 })}>
      <Pattern seed={seed} size={96} />
      <View style={{ flex: stacked ? undefined : 1, gap: 6 }}>
        <Text style={{ color: c.ink, fontSize: 15, fontWeight: '700' }}>{title}</Text>
        <Text style={{ color: c.secondary, fontSize: 13 }}>{detail}</Text>
        <Text style={{ color: c.primary, fontSize: 13, fontWeight: '600' }}>Toucher pour agrandir</Text>
      </View>
    </Pressable>
    {/* Toujours blanc, même en thème sombre : c'est ce que lit un lecteur de codes. */}
    <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
      <Pressable accessibilityRole="button" accessibilityLabel="Fermer le QR code" onPress={() => setOpen(false)} style={{ flex: 1, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 24 }}>
        <Text style={{ color: '#252B6A', fontSize: 24, fontWeight: '800', textAlign: 'center' }}>{title}</Text>
        <Pattern seed={seed} size={Math.min(width - 48, 360)} />
        <Text style={{ color: '#252B6A', fontSize: 17, fontWeight: '700' }}>{reference}</Text>
        <Text style={{ color: '#4C5585', fontSize: 15 }}>Toucher l’écran pour fermer</Text>
      </Pressable>
    </Modal>
  </>;
}

function Pattern({ seed, size }: { seed: string; size: number }) {
  const cells = useMemo(() => decorativeBoardingCells(seed), [seed]);
  const eye = (x: number, y: number) => <G key={`${x}-${y}`}><Rect x={x} y={y} width={7} height={7} fill="#252B6A" /><Rect x={x + 1} y={y + 1} width={5} height={5} fill="#FFFFFF" /><Rect x={x + 2} y={y + 2} width={3} height={3} fill="#252B6A" /></G>;
  return <Svg width={size} height={size} viewBox="-1 -1 27 27" accessibilityLabel="QR code"><Rect x={-1} y={-1} width={27} height={27} fill="#FFFFFF" />{cells.map(([x, y]) => <Rect key={`${x}:${y}`} x={x} y={y} width={1.02} height={1.02} fill="#252B6A" />)}{eye(0, 0)}{eye(18, 0)}{eye(0, 18)}</Svg>;
}

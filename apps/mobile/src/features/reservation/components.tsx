import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../theme';
import { Icon, type IconName } from '../../components/Icon';

export function FieldRow({ icon, label, value, onPress, last = false }: { icon: IconName; label: string; value: string; onPress: () => void; last?: boolean }) {
  const c = useColors();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${label} : ${value}, modifier`} style={({ pressed }) => [styles.field, { borderBottomColor: c.line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, opacity: pressed ? 0.6 : 1 }]}>
    <Icon name={icon} color={c.secondary} /><View style={{ flex: 1, gap: 5 }}><Text style={{ color: c.secondary, fontSize: 13 }}>{label}</Text><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{value}</Text></View><Icon name="chevron" size={16} color={c.secondary} />
  </Pressable>;
}
export function RoundButton({ icon, label, onPress, disabled = false, size = 48 }: { icon: IconName; label: string; onPress: () => void; disabled?: boolean; size?: number }) {
  const c = useColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: c.surface, opacity: disabled ? 0.35 : pressed ? 0.65 : 1, alignItems: 'center', justifyContent: 'center' })}><Icon name={icon} color={c.ink} /></Pressable>;
}
export function Panel({ title, visible, onClose, children, footer }: { title: string; visible: boolean; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const c = useColors(); const inset = useSafeAreaInsets();
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
    <View style={styles.backdrop}><Pressable accessibilityRole="button" accessibilityLabel="Fermer le panneau" onPress={onClose} style={StyleSheet.absoluteFill} /><View accessibilityViewIsModal style={[styles.panel, { backgroundColor: c.background, paddingBottom: Math.max(inset.bottom, 20), maxHeight: '88%',width: '100%',maxWidth: 720,alignSelf: 'center' }]}>
      <View style={styles.panelHeading}><Text accessibilityRole="header" style={{ color: c.ink, fontSize: 24, fontWeight: '700', flex: 1 }}>{title}</Text><RoundButton icon="close" label="Fermer" onPress={onClose} /></View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: 24, gap: 16, paddingBottom: 20 }}>{children}</ScrollView>
      {footer && <View style={{ paddingHorizontal: 24, paddingTop: 12 }}>{footer}</View>}
    </View></View>
  </Modal>;
}
export function Counter({ label, detail, value, min = 0, max = 9, onChange }: { label: string; detail?: string; value: number; min?: number; max?: number; onChange: (value: number) => void }) {
  const c = useColors();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}><View style={{ flex: 1, gap: 4 }}><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600' }}>{label}</Text>{detail && <Text style={{ color: c.secondary, fontSize: 13 }}>{detail}</Text>}</View><RoundButton icon="minus" label={`Diminuer ${label.toLowerCase()}`} disabled={value <= min} onPress={() => onChange(value - 1)} /><Text accessibilityLiveRegion="polite" style={{ color: c.ink, fontSize: 19, minWidth: 24, textAlign: 'center', fontVariant: ['tabular-nums'] }}>{value}</Text><RoundButton icon="plus" label={`Augmenter ${label.toLowerCase()}`} disabled={value >= max} onPress={() => onChange(value + 1)} /></View>;
}
const styles = StyleSheet.create({
  field: { minHeight: 84, paddingVertical: 16, flexDirection: 'row', gap: 16, alignItems: 'center' },
  backdrop: { flex: 1, backgroundColor: '#0A153D66', justifyContent: 'flex-end' },
  panel: { borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  panelHeading: { paddingHorizontal: 24, paddingVertical: 18, flexDirection: 'row', alignItems: 'center', gap: 12 },
});

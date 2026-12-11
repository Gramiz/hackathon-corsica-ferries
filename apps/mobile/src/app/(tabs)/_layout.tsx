import { usePathname } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useNativeMap } from '../../lib/native-map-context';
import { useColors } from '../../theme';
export default function TabLayout() {
  const c = useColors();
  // La barre est posée sur la mer marine : l'onglet actif passe en jaune en 3D. En 2D, la coque claire ou la
  // mer passent dessous selon le zoom, d'où un bleu intermédiaire lisible sur les deux.
  const { display } = useNativeMap();
  const onMap = usePathname() === '/';
  return <NativeTabs tintColor={onMap ? display === '3d' ? c.accent : '#6E7BE8' : c.primary} activityEnabled={false}>
    <NativeTabs.Trigger name="index"><NativeTabs.Trigger.Label>Carte</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="map.fill" md="map" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="services"><NativeTabs.Trigger.Label>Services</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="grid_view" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="ticket"><NativeTabs.Trigger.Label>Mon billet</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="ticket.fill" md="confirmation_number" /></NativeTabs.Trigger>
  </NativeTabs>;
}

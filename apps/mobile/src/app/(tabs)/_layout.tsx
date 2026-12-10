import { NativeTabs } from 'expo-router/native-tabs';
import { useColors } from '../../theme';
export default function TabLayout() {
  const c = useColors();
  return <NativeTabs tintColor={c.primary} activityEnabled={false}>
    <NativeTabs.Trigger name="index"><NativeTabs.Trigger.Label>Carte</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="map.fill" md="map" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="services"><NativeTabs.Trigger.Label>Services</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" md="grid_view" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="ticket"><NativeTabs.Trigger.Label>Mon billet</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="ticket.fill" md="confirmation_number" /></NativeTabs.Trigger>
  </NativeTabs>;
}

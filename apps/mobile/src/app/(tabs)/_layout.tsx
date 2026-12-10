import { NativeTabs } from 'expo-router/native-tabs';
import { useColors } from '../../theme';
export default function TabLayout() {
  const c = useColors();
  return <NativeTabs tintColor={c.primary} backgroundColor={c.nav} disableTransparentOnScrollEdge>
    <NativeTabs.Trigger name="index"><NativeTabs.Trigger.Label>Accueil</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="house.fill" md="home" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="trip"><NativeTabs.Trigger.Label>Mes voyages</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="ticket.fill" md="confirmation_number" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="group"><NativeTabs.Trigger.Label>Mon groupe</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="person.2.fill" md="group" /></NativeTabs.Trigger>
    <NativeTabs.Trigger name="account"><NativeTabs.Trigger.Label>Compte</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="person.crop.circle" md="account_circle" /></NativeTabs.Trigger>
  </NativeTabs>;
}

import { NativeTabs } from 'expo-router/native-tabs';
import { useColors } from '../../theme';
export default function TabLayout() {
  const c = useColors();
  return <NativeTabs tintColor={c.primary} backgroundColor={c.nav} disableTransparentOnScrollEdge>
    <NativeTabs.Trigger name="index"><NativeTabs.Trigger.Label>Mon voyage</NativeTabs.Trigger.Label><NativeTabs.Trigger.Icon sf="house.fill" md="home" /></NativeTabs.Trigger>
  </NativeTabs>;
}

import { Platform, useColorScheme } from 'react-native';
export const palette = {
  light: { background: '#F5F5F7', surface: '#FFFFFF', nav: '#EBEBEB', ink: '#252B6A', secondary: '#4C5585', line: '#DDE1EC', accent: '#FFED00', onAccent: '#252B6A', primary: '#252B6A', onPrimary: '#FFFFFF', muted: '#EBEBEB', danger: '#A52B39', success: '#1E8A5A' },
  dark: { background: '#101526', surface: '#1A2137', nav: '#1A2137', ink: '#F4F5FA', secondary: '#B3BDD2', line: '#39435C', accent: '#FFED00', onAccent: '#252B6A', primary: '#BFC5FF', onPrimary: '#172044', muted: '#303950', danger: '#FFA7B0', success: '#8DD8AF' },
};
export type Colors = typeof palette.light;
// Le web utilise toujours le thème jour (fond #F4F5F9, cartes blanches, marine, jaune en aplat).
export const dayPalette: Colors = { ...palette.light, background: '#F4F5F9', nav: '#FFFFFF', secondary: '#5A6190' };
export const useColors = (): Colors => {
  const scheme = useColorScheme();
  return Platform.OS==='web' ? dayPalette : palette[scheme === 'dark' ? 'dark' : 'light'];
};

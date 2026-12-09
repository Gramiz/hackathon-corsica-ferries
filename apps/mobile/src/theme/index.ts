import { Platform, useColorScheme } from 'react-native';
export const palette = {
  light: { background: '#F6F7FA', surface: '#FFFFFF', ink: '#20264F', secondary: '#59617A', line: '#DDE1EB', accent: '#FFED00', onAccent: '#252B6A', primary: '#252B6A', onPrimary: '#FFFFFF', muted: '#E8EBF1', danger: '#A52B39', success: '#236645' },
  dark: { background: '#101526', surface: '#1A2137', ink: '#F4F5FA', secondary: '#B3BDD2', line: '#39435C', accent: '#FFED00', onAccent: '#252B6A', primary: '#BFC5FF', onPrimary: '#172044', muted: '#303950', danger: '#FFA7B0', success: '#8DD8AF' },
};
export type Colors = typeof palette.light;
export const nightPalette: Colors = { background: '#101A3A',surface: '#1C2850',ink: '#F4F6FC',secondary: '#BCC7DF',line: '#405076',accent: '#FFED00',onAccent: '#252B6A',primary: '#FFED00',onPrimary: '#252B6A',muted: '#293859',danger: '#FFADB9',success: '#99E0BC' };
export const useColors = (): Colors => {
  const scheme = useColorScheme();
  return Platform.OS==='web' ? nightPalette : palette[scheme === 'dark' ? 'dark' : 'light'];
};

import { Alert,Platform } from 'react-native';
export const notify = { alert(title: string,message?: string) {
  if (Platform.OS==='web') window.alert([title,message].filter(Boolean).join('\n\n'));
  else Alert.alert(title,message);
} };

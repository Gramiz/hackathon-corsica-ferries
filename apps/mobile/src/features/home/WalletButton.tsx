import React, { useEffect, useState, type ComponentType } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, Text, View, type ViewProps } from 'react-native';
import { requireNativeView, requireOptionalNativeModule } from 'expo';
import { Icon } from '../../components/Icon';
import { api, apiUrl } from '../../lib/api';
import { useColors } from '../../theme';

// Bouton officiel d'Apple (modules/wallet-button). Absent d'une app construite avant lui : bouton de secours.
const AppleButton: ComponentType<ViewProps & { onAdd: () => void }> | null =
  Platform.OS === 'ios' && requireOptionalNativeModule('WalletButton') ? requireNativeView('WalletButton') : null;

/** Ajout de la carte d'embarquement à Cartes (iPhone). La carte est fabriquée et signée par l'API. */
export function WalletButton({ reference }: { reference: string }) {
  const c = useColors();
  const [unavailable, setUnavailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [issue, setIssue] = useState('');
  useEffect(() => {
    let active = true;
    setIssue('');
    // Masqué seulement si le serveur dit ne pas pouvoir signer : hors ligne, le bouton reste et explique l'échec.
    if (Platform.OS === 'ios') api<{ available: boolean }>('/wallet', 'passenger', 'CORSICA')
      .then(result => { if (active) setUnavailable(!result.available); }).catch(() => undefined);
    return () => { active = false; };
  }, [reference]);
  if (Platform.OS !== 'ios' || unavailable) return null;
  const add = async () => {
    setIssue(''); setBusy(true);
    try {
      const { path } = await api<{ path: string }>(`/reservations/${encodeURIComponent(reference)}/wallet`, 'passenger', 'CORSICA', { method: 'POST', body: '{}' });
      // Safari reconnaît le fichier et propose l'ajout à Cartes.
      await Linking.openURL(`${apiUrl}${path}`);
    } catch (error) { setIssue(error instanceof Error ? error.message : 'Ajout impossible. Réessayez.'); }
    finally { setBusy(false); }
  };
  return <View style={{ gap: 8 }}>
    {AppleButton ? <View style={{ height: 52, justifyContent: 'center' }}>
      <AppleButton style={{ height: 52, opacity: busy ? .5 : 1 }} onAdd={() => { if (!busy) void add(); }} />
      {busy && <ActivityIndicator color="#FFFFFF" style={{ position: 'absolute', right: 16 }} />}
    </View> :
      <Pressable accessibilityRole="button" accessibilityState={{ busy }} disabled={busy} onPress={() => void add()}
        style={({ pressed }) => ({ minHeight: 52, borderRadius: 12, backgroundColor: '#000000', borderWidth: 1, borderColor: '#8E8E93', flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, opacity: pressed || busy ? .7 : 1 })}>
        {busy ? <ActivityIndicator color="#FFFFFF" /> : <Icon name="wallet" color="#FFFFFF" size={22} />}
        <Text style={{ color: '#FFFFFF', fontSize: 17, fontWeight: '600' }}>Ajouter à Cartes Apple</Text>
      </Pressable>}
    {!!issue && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 15 }}>{issue}</Text>}
  </View>;
}

import { notify } from '../../lib/notify';
import React, { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAccount } from '../../lib/account-context';
import { useBoat } from '../../lib/boat-context';
import { useColors } from '../../theme';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Panel } from '../reservation/components';
import { AccountForm } from './AccountForm';
export default function AccountScreen() {
  const c = useColors(); const { account, logout, ready } = useAccount(); const { stepFree, setStepFree } = useBoat();
  const [form, setForm] = useState<'login' | 'register' | null>(null); const [busy, setBusy] = useState(false);
  return <Page><Title title="Votre compte" subtitle="Vos voyages, à votre rythme." />
    <Surface><Icon name="person" size={44} color={c.primary} /><Text style={{ color: c.ink, fontSize: 27, fontWeight: '700' }}>{account ? `Bonjour ${account.name}` : 'Bienvenue à bord'}</Text><Body muted>{account ? account.email : 'Retrouvez votre profil et votre groupe sur vos appareils.'}</Body>{!account && <><Action title="Me connecter" disabled={!ready} onPress={() => setForm('login')} /><Action title="Créer un compte" secondary disabled={!ready} onPress={() => setForm('register')} /></>}</Surface>
    <Section title="Vos préférences"><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}><View style={{ flex: 1, gap: 4 }}><Body>Guidage sans escalier</Body><Body muted>Utilisé pour rejoindre votre cabine.</Body></View><Switch accessibilityLabel="Guidage sans escalier" value={stepFree} onValueChange={setStepFree} /></View></Section>
    <Section title="Démonstrations"><Action secondary title="Parcours depuis une réservation existante" onPress={() => router.push('/integration-demo')} /></Section>
    <Section title="À bord"><Action secondary title="Parcours équipage de démonstration" onPress={() => router.push('/crew')} /></Section>
    {account && <Action secondary title="Me déconnecter" busy={busy} onPress={() => { setBusy(true); void logout().catch(() => notify.alert('Connexion nécessaire','Réessayez lorsque l’API est accessible.')).finally(() => setBusy(false)); }} />}
    <Body muted>Comptes et réservations du prototype uniquement. Les comptes Corsica Club et les titres de transport officiels ne sont pas connectés à cette démonstration.</Body>
    <Panel title={form === 'register' ? 'Créer mon compte' : 'Me connecter'} visible={!!form} onClose={() => setForm(null)}>{form && <AccountForm key={form} initialMode={form} onDone={() => setForm(null)} />}</Panel>
  </Page>;
}

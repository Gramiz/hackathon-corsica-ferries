import React, { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { useAccount } from '../../lib/account-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';

export function AccountForm({ initialMode = 'login', onDone }: { initialMode?: 'login' | 'register'; onDone: () => void }) {
  const c = useColors(); const { authenticate } = useAccount();
  const [mode, setMode] = useState(initialMode); const [name, setName] = useState(''); const [email, setEmail] = useState(''); const [password, setPassword] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && password.length >= (mode === 'register' ? 8 : 1) && (mode === 'login' || !!name.trim());
  const inputStyle = { color: c.ink, backgroundColor: c.surface, minHeight: 54, borderRadius: 12, padding: 16, fontSize: 17 };
  async function submit() { setBusy(true); setError(''); try { await authenticate(mode,email.trim(),password,name.trim()); onDone(); } catch (e) { setError(e instanceof Error && !/Network|fetch|abort|timeout/i.test(e.message) ? e.message : 'Connexion impossible. Vérifiez que l’API est démarrée.'); } finally { setBusy(false); } }
  return <View style={{ gap: 18 }}><Body muted>Compte propre au prototype, indépendant de Corsica Club. Utilisez des identifiants de test.</Body>
    {mode === 'register' && <View style={{ gap: 8 }}><Body>Prénom</Body><TextInput accessibilityLabel="Prénom" value={name} onChangeText={setName} maxLength={80} autoComplete="given-name" placeholder="Votre prénom" placeholderTextColor={c.secondary} style={inputStyle} /></View>}
    <View style={{ gap: 8 }}><Body>E-mail</Body><TextInput accessibilityLabel="Adresse e-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" maxLength={200} placeholder="vous@exemple.fr" placeholderTextColor={c.secondary} style={inputStyle} /></View>
    <View style={{ gap: 8 }}><Body>Mot de passe</Body><TextInput accessibilityLabel="Mot de passe" value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} maxLength={128} placeholder={mode === 'register' ? 'Au moins 8 caractères' : 'Votre mot de passe'} placeholderTextColor={c.secondary} style={inputStyle} /></View>
    {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 14 }}>{error}</Text>}
    <Action title={mode === 'login' ? 'Me connecter' : 'Créer mon compte de test'} onPress={() => void submit()} disabled={!valid} busy={busy} />
    <Pressable disabled={busy} onPress={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} accessibilityRole="button" style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.primary, fontSize: 16, fontWeight: '600' }}>{mode === 'login' ? 'Créer un compte' : 'J’ai déjà un compte'}</Text></Pressable>
  </View>;
}

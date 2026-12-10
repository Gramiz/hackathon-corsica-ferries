import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Keyboard, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { formatPrice, proposeCabinGroups, type Cabin, type CabinGroupProposal, type Deck } from '@corsica/shared';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Counter } from './components';

export function GroupCabinChooser({ cabins,occupied,people,accessibleRequired,blockedEdges,requiredCount,onChoose }: {
  cabins: Cabin[]; occupied: string[]; people: number; accessibleRequired: boolean;
  blockedEdges: string[]; requiredCount?: number; onChoose: (proposal: CabinGroupProposal) => void;
}) {
  const c = useColors();
  const minimum = Math.max(1,Math.ceil(people / Math.max(1,...cabins.map(cabin => cabin.capacity))));
  const [count,setCount] = useState(Math.min(4,minimum));
  const [budget,setBudget] = useState(''); const [deck,setDeck] = useState<Deck | undefined>();
  const [windowOnly,setWindowOnly] = useState(false);
  const [proposals,setProposals] = useState<CabinGroupProposal[] | null>(null);
  const [error,setError] = useState(''); const [busy,setBusy] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const revision = useRef(0);
  const inventory = cabins.map(cabin => `${cabin.id}:${cabin.priceCents}:${cabin.capacity}:${Number(cabin.accessible)}:${Number(cabin.window)}`).join('|');
  const availability = [...occupied].sort().join('|');
  const blocked = [...blockedEdges].sort().join('|');
  useLayoutEffect(() => {
    revision.current++; if (timer.current) clearTimeout(timer.current);
    setProposals(null); setBusy(false); setError('');
  }, [count,requiredCount,budget,deck,windowOnly,inventory,availability,blocked,people,accessibleRequired]);
  useEffect(() => () => { revision.current++; if (timer.current) clearTimeout(timer.current); }, []);
  function search() {
    Keyboard.dismiss(); setError('');
    const raw = budget.trim().replace(',','.');
    if (raw && (!/^\d{1,6}(\.\d{1,2})?$/.test(raw) || Number(raw) <= 0)) { setError('Saisissez un budget positif, par exemple 250 ou 250,50.'); return; }
    const budgetCents = raw ? Math.round(Number(raw)*100) : undefined;
    setBusy(true); const version = ++revision.current;
    timer.current = setTimeout(() => {
      if (version !== revision.current) return;
      const next = proposeCabinGroups(windowOnly ? cabins.filter(cabin => cabin.window) : cabins,{ people,count: requiredCount ?? count,occupied,budgetCents,deck,accessibleRequired,blockedEdges });
      if (version !== revision.current) return;
      setProposals(next); setBusy(false);
      AccessibilityInfo.announceForAccessibility(next.length ? `${next.length} propositions de cabines proches disponibles.` : 'Aucune combinaison compatible. Modifiez le budget, le pont ou les préférences.');
    },30);
  }
  return <>
    <Body>{people} voyageur{people>1?'s':''} sur cette réservation. Choisissez des cabines sur un même pont.</Body>
    {requiredCount ? <Body style={{ fontWeight: '700' }}>Votre dossier prévoit exactement {requiredCount} cabine{requiredCount > 1 ? 's' : ''}. Ce nombre est fixé par votre réservation.</Body> : <Counter label="Nombre de cabines" detail="Pour cette réservation" value={count} min={Math.min(4,minimum)} max={4} onChange={setCount} />}
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.ink,fontSize: 17,fontWeight: '600' }}>Budget total des cabines</Text>
      <TextInput value={budget} onChangeText={setBudget} keyboardType="decimal-pad" returnKeyType="done" maxLength={10} accessibilityLabel="Budget total des cabines en euros, facultatif" placeholder="Sans limite" placeholderTextColor={c.secondary} style={{ backgroundColor: c.surface,color: c.ink,padding: 16,borderRadius: 12,fontSize: 17,minHeight: 52 }} />
      <Text style={{ color: c.secondary,fontSize: 13 }}>En euros, hors traversée et véhicule.</Text>
    </View>
    <View style={{ gap: 10 }}>
      <Body style={{ fontWeight: '600' }}>Pont souhaité</Body>
      <View style={{ flexDirection: 'row',flexWrap: 'wrap',gap: 8 }}>{[undefined,4,5,6].map(value => <Pressable key={value ?? 'all'} accessibilityRole="button" accessibilityState={{ selected: deck === value }} onPress={() => setDeck(value as Deck | undefined)} style={({ pressed }) => ({ minHeight: 48,paddingHorizontal: 16,borderRadius: 12,justifyContent: 'center',backgroundColor: deck === value ? c.accent : c.surface,opacity: pressed ? .6 : 1 })}><Text style={{ color: deck === value ? c.onAccent : c.ink,fontSize: 15,fontWeight: '600' }}>{value ? `Pont ${value}` : 'Tous'}</Text></Pressable>)}</View>
    </View>
    <View style={{ minHeight: 48,flexDirection: 'row',alignItems: 'center',gap: 12 }}><Body style={{ flex: 1 }}>Toutes avec hublot</Body><Switch accessibilityLabel="Uniquement des cabines avec hublot" value={windowOnly} onValueChange={setWindowOnly} /></View>
    {accessibleRequired && <Body muted>La proposition doit comprendre au moins une cabine adaptée et un trajet sans escalier dans le plan de démonstration.</Body>}
    {!!error && <Text accessibilityLiveRegion="polite" style={{ color: c.danger,fontSize: 14 }}>{error}</Text>}
    <Action title="Trouver des cabines proches" onPress={search} busy={busy} disabled={minimum>4} />
    {proposals?.length === 0 && <View style={{ gap: 8,paddingVertical: 12 }}><Body style={{ fontWeight: '700' }}>Aucune combinaison compatible</Body><Body muted>Augmentez le budget, choisissez un autre pont ou assouplissez les préférences. Les cabines prises et les trajets bloqués sont exclus.</Body></View>}
    {proposals?.map(proposal => <View key={proposal.id} style={{ padding: 18,borderRadius: 16,backgroundColor: c.surface,gap: 12 }}>
      <View style={{ flexDirection: 'row',alignItems: 'flex-start',gap: 12 }}><Text style={{ color: c.ink,fontSize: 19,fontWeight: '700',flex: 1 }}>{proposal.title}</Text><Text style={{ color: c.ink,fontSize: 21,fontWeight: '700' }}>{formatPrice(proposal.priceCents)}</Text></View>
      <Text style={{ color: c.ink,fontSize: 16 }}>Cabines {proposal.cabinIds.join(', ')}</Text>
      {proposal.reasons.map(reason => <View key={reason} style={{ flexDirection: 'row',alignItems: 'flex-start',gap: 8 }}><Icon name="check" size={17} color={c.primary} /><Text style={{ color: c.secondary,fontSize: 14,flex: 1,lineHeight: 20 }}>{reason}</Text></View>)}
      <Action secondary title={proposal.cabinIds.length === 1 ? 'Choisir cette cabine' : `Choisir ces ${proposal.cabinIds.length} cabines`} onPress={() => onChoose(proposal)} />
    </View>)}
    <Text style={{ color: c.secondary,fontSize: 12,lineHeight: 18 }}>Propositions calculées sur les couloirs du plan de démonstration, puis départagées par les positions. Distances, tarifs et équipements à confirmer avec les données de la compagnie. Les billets des autres participants restent indépendants.</Text>
  </>;
}

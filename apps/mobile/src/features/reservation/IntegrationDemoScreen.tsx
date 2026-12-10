import React, { useEffect, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { router, usePathname } from 'expo-router';
import { formatDate, passengerLabel, type CabinSelectionContext } from '@corsica/shared';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { useReservation } from '../../lib/reservation-context';
import { useBoat } from '../../lib/boat-context';
import { api } from '../../lib/api';
import { useColors } from '../../theme';

const scenarios = [
  { id: 'DEMO-FAMILLE-001', label: 'Famille · 2 cabines' },
  { id: 'DEMO-DUO-001', label: 'Duo · 1 cabine' },
  { id: 'DEMO-PMR-001', label: 'Accès adapté · 1 cabine' },
];
export default function IntegrationDemoScreen() {
  const c = useColors();
  const pathname = usePathname();
  const { selectionContext, selectionResult, openSelection } = useReservation();
  const { group, setDestination, setStepFree } = useBoat();
  const [reservationId, setReservationId] = useState(selectionContext?.reservationId ?? scenarios[0]!.id);
  const [context, setContext] = useState<CabinSelectionContext | null>(selectionContext);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [revision, retry] = useState(0);
  useEffect(() => {
    let active = true;
    setError(''); setContext(null); setBusy(true);
    api<CabinSelectionContext>(`/selection/contexts/${reservationId}`, 'passenger', group)
      .then(next => { if (active) setContext(next); })
      .catch(issue => { if (active) setError((issue as Error).message); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [reservationId, group, revision]);
  const result = selectionResult?.reservationId === reservationId && (!context || selectionResult.sailingId === context.journey.sailing.id) ? selectionResult : null;
  return <Page withHeader={pathname !== '/'}>
    <Title title="Vos cabines vous attendent." subtitle="Votre traversée est réservée. Choisissez maintenant vos numéros de cabines." />
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {scenarios.map(scenario => <Pressable key={scenario.id} accessibilityRole="button" accessibilityState={{ selected: reservationId === scenario.id }} onPress={() => setReservationId(scenario.id)} style={{ minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 12, backgroundColor: reservationId === scenario.id ? c.accent : c.surface }}><Text style={{ color: reservationId === scenario.id ? c.onAccent : c.ink, fontWeight: '600', fontSize: 15 }}>{scenario.label}</Text></Pressable>)}
    </View>
    {busy && <Body>Chargement de votre dossier…</Body>}
    {!!error && <><Body style={{ color: c.danger }}>{error}</Body><Action title="Recharger le dossier" onPress={() => retry(value => value + 1)} /></>}
    {context && <>
      <Surface><Body style={{ fontWeight: '700' }}>{context.journey.sailing.departure} → {context.journey.sailing.arrival}</Body><Body>{formatDate(context.journey.sailing.date)} · {context.journey.sailing.vesselName}</Body><Body muted>{passengerLabel(context.journey.search)}</Body><Body>{context.requiredCabinCount} cabine{context.requiredCabinCount > 1 ? 's' : ''} prévue{context.requiredCabinCount > 1 ? 's' : ''} dans votre réservation</Body><Body muted>Référence : {context.reservationId}</Body></Surface>
      <Section title={result ? 'Vos numéros choisis' : 'Choisir vos emplacements'}>
        {result && <><Body style={{ fontWeight: '700', fontSize: 24 }}>Cabines {result.cabinIds.join(' · ')}</Body><Body muted>Les numéros ont été renvoyés au dossier simulé. Le système de réservation reste responsable de leur attribution définitive.</Body></>}
        <Action title={result ? 'Modifier mes cabines' : 'Choisir sur le bateau'} onPress={() => { openSelection(context); router.push('/cabins'); }} />
        {result && <Action secondary title="Découvrir le trajet à bord" onPress={() => { setDestination(result.cabinIds[0]!); setStepFree(context.journey.search.accessible); router.push('/guidance'); }} />}
      </Section>
    </>}
    <Body muted>Démonstration avec des dossiers et des disponibilités simulés. Aucun système officiel Corsica Ferries n’est connecté.</Body>
    {Platform.OS === 'web' && <Action secondary title="Tester l’intégration dans une page hôte" onPress={() => { window.location.href = '/integration-host.html'; }} />}
  </Page>;
}

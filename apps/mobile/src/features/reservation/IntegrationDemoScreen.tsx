import React, { useMemo } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { defaultSearch, demoSailings, resolveJourney, formatDate, formatPrice, passengerLabel, type CabinSelectionContext } from '@corsica/shared';
import { Action, Body, Page, Section, Surface, Title } from '../../components/ui';
import { useReservation } from '../../lib/reservation-context';

export default function IntegrationDemoScreen() {
  const { selectionContext,selectionResult,openSelection,continueReservation } = useReservation();
  const example = useMemo<CabinSelectionContext>(() => {
    const search = { ...defaultSearch(),adults: 4,children: 2,babies: 0 };
    const sailing = demoSailings(search)[0]!;
    return { version: 1,reservationId: 'DEMO-FAMILLE-001',journey: resolveJourney(search,sailing.id)! };
  },[]);
  const context = selectionContext ?? example;
  const result = selectionResult?.reservationId===context.reservationId && selectionResult.sailingId===context.journey.sailing.id ? selectionResult : null;
  return <Page withHeader>
    <Title title="Votre réservation en cours" subtitle="Démonstration d’un parcours commencé chez la compagnie." />
    <Surface><Body style={{ fontWeight: '700' }}>{context.journey.sailing.departure} → {context.journey.sailing.arrival}</Body><Body>{formatDate(context.journey.sailing.date)} · {context.journey.sailing.vesselName}</Body><Body muted>{passengerLabel(context.journey.search)}</Body><Body muted>Référence : {context.reservationId}</Body></Surface>
    <Section title={result ? 'Vos cabines choisies' : 'Il reste à choisir vos cabines'}>
      {result ? <><Body>Cabines {result.cabinIds.join(', ')}</Body><Body style={{ fontWeight: '700' }}>Total cabines : {formatPrice(result.cabinTotalCents)}</Body><Body muted>Votre sélection est revenue dans la réservation en cours. Les cabines seront réservées à la confirmation.</Body><Action title="Poursuivre la réservation" onPress={() => { continueReservation(); router.push('/checkout'); }} /></> : <Body muted>Ouvrez le plan du navire pour choisir deux cabines ou plus pour votre famille.</Body>}
      <Action secondary={!!result} title={result ? 'Recommencer le choix des cabines' : 'Choisir sur le bateau'} onPress={() => { openSelection(context); router.push('/cabins'); }} />
    </Section>
    <View><Body muted>Ce scénario simule l’échange avec un outil de réservation existant. Aucun système officiel Corsica Ferries n’est connecté.</Body></View>
  </Page>;
}

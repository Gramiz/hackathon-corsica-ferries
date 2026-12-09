import React, { useState } from 'react';
import { Alert, Switch, View } from 'react-native';
import { boat, findRoute, originNode, type Deck } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useColors } from '../../theme';
import { Action, Body, Connection, Page, Section, Surface, Title } from '../../components/ui';
import { BoatMap } from './BoatMap';
export default function GuidanceScreen() {
  const { state, destination, stepFree, setStepFree, connected, error, refresh, mutate } = useBoat();
  const [busy, setBusy] = useState(false);
  const c = useColors();
  const cabin = state?.cabins.find(item => item.id === destination);
  const blocked = state?.incidents.filter(i => i.active).map(i => i.edgeId) ?? [];
  const route = cabin ? findRoute(originNode, cabin.doorNode, { stepFree, blockedEdges: blocked }) : null;
  const request = state?.requests.find(item => item.cabinId === destination);
  async function signal() { setBusy(true); try { await mutate(`/cabins/${destination}/opening`); } catch (e) { Alert.alert('Signalement impossible', (e as Error).message); } finally { setBusy(false); } }
  return <Page withHeader><Title title={`Cabine ${destination ?? '—'}`} subtitle={boat.name} /><Connection connected={connected} error={error} retry={() => void refresh()} /><Surface><Body muted>Départ simulé : pont 5, couloir central. La localisation réelle par QR code n’est pas encore intégrée.</Body><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Body>Trajet sans escalier</Body><Switch accessibilityLabel="Trajet sans escalier" value={stepFree} onValueChange={setStepFree} /></View></Surface>
    {blocked.length > 0 && <Body style={{ color: c.danger }}>Un ascenseur est indisponible. Votre trajet tient compte des incidents signalés.</Body>}
    {cabin && state && <BoatMap deck={cabin.deck as Deck} cabins={state.cabins} occupied={state.occupiedCabinIds} selected={[cabin.id]} route={route} />}
    <Section title={route ? 'Votre itinéraire' : 'Un accompagnement est nécessaire'}>{route ? route.instructions.map((instruction, index) => <Body key={instruction}>{index + 1}. {instruction}</Body>) : <Body>Aucun trajet compatible n’est disponible depuis le point de départ. Contactez l’accueil ou un membre de l’équipage pour être accompagné.</Body>}</Section>
    {request ? <Surface><Body style={{ fontWeight: '600' }}>{request.status === 'waiting' ? 'Votre arrivée a été signalée à l’équipage.' : request.status === 'on_the_way' ? 'Un steward est en route dans votre couloir.' : 'Votre cabine a été ouverte.'}</Body></Surface> : <Action title="Je suis devant ma cabine" onPress={() => void signal()} disabled={!cabin || !!error} busy={busy} />}
  </Page>;
}

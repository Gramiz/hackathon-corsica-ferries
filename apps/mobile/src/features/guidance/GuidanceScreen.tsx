import { notify } from '../../lib/notify';
import React, { useState } from 'react';
import { Pressable, Switch, Text, View } from 'react-native';
import { boat, findRoute, originNode, nodes, type Deck } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useColors } from '../../theme';
import { Action, Body, Connection, Page, Section, Surface, Title } from '../../components/ui';
import { BoatMap } from './BoatMap';
import { Panel } from '../reservation/components';
import { Icon } from '../../components/Icon';
export default function GuidanceScreen() {
  const { state, destination, stepFree, setStepFree, connected, error, refresh, mutate } = useBoat();
  const [busy, setBusy] = useState(false);
  const [from,setFrom] = useState(originNode); const [choosingOrigin,setChoosingOrigin] = useState(false);
  const starts = nodes.filter(node => node.id.includes('-corridor-'));
  const start = starts.find(node => node.id===from)!;
  const startLabel = (node: typeof start) => `${node.id.endsWith('-1') ? 'Couloir central avant' : node.id.endsWith('-2') ? 'Couloir central arrière' : node.label} · pont ${node.deck}`;
  const c = useColors();
  const cabin = state?.cabins.find(item => item.id === destination);
  const blocked = state?.incidents.filter(i => i.active).map(i => i.edgeId) ?? [];
  const route = cabin ? findRoute(from, cabin.doorNode, { stepFree, blockedEdges: blocked }) : null;
  const request = state?.requests.find(item => item.cabinId === destination);
  async function signal() { setBusy(true); try { await mutate(`/cabins/${destination}/opening`); } catch (e) { notify.alert('Signalement impossible', (e as Error).message); } finally { setBusy(false); } }
  return <Page withHeader><Title title={`Cabine ${destination ?? '—'}`} subtitle={boat.name} /><Connection connected={connected} error={error} retry={() => void refresh()} /><Surface><Body muted>Point de départ choisi manuellement · position non suivie.</Body><Pressable accessibilityRole="button" accessibilityLabel={`Modifier mon départ : ${startLabel(start)}`} onPress={() => setChoosingOrigin(true)} style={{ minHeight: 52,flexDirection: 'row',alignItems: 'center',gap: 12 }}><Icon name="pin" color={c.primary} /><Text style={{ color: c.ink,fontSize: 17,fontWeight: '600',flex: 1 }}>{startLabel(start)}</Text><Icon name="chevron" size={17} color={c.secondary} /></Pressable><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Body>Trajet sans escalier</Body><Switch accessibilityLabel="Trajet sans escalier" value={stepFree} onValueChange={setStepFree} /></View></Surface>
    {blocked.length > 0 && <Body style={{ color: c.danger }}>Un ascenseur est indisponible. Votre trajet tient compte des incidents signalés.</Body>}
    {cabin && state && <BoatMap deck={cabin.deck as Deck} cabins={state.cabins} occupied={state.occupiedCabinIds} selected={[cabin.id]} route={route} />}
    <Section title={route ? 'Votre itinéraire' : 'Un accompagnement est nécessaire'}>{route ? route.instructions.map((instruction, index) => <Body key={instruction}>{index + 1}. {instruction}</Body>) : <Body>Aucun trajet compatible n’est disponible depuis le point de départ. Contactez l’accueil ou un membre de l’équipage pour être accompagné.</Body>}</Section>
    {request ? <Surface><Body style={{ fontWeight: '600' }}>{request.status === 'waiting' ? 'Votre arrivée a été signalée à l’équipage.' : request.status === 'on_the_way' ? 'Un steward est en route dans votre couloir.' : 'Votre cabine a été ouverte.'}</Body></Surface> : <Action title="Je suis devant ma cabine" onPress={() => void signal()} disabled={!cabin || !!error} busy={busy} />}
    <Panel title="Votre point de départ" visible={choosingOrigin} onClose={() => setChoosingOrigin(false)}><Body muted>Choisissez le repère le plus proche dans le plan de démonstration.</Body>{starts.map(node => <Pressable key={node.id} accessibilityRole="button" accessibilityState={{ selected: node.id===from }} onPress={() => { setFrom(node.id); setChoosingOrigin(false); }} style={{ minHeight: 56,flexDirection: 'row',alignItems: 'center',gap: 12,borderBottomWidth: .5,borderColor: c.line }}><Text style={{ color: c.ink,fontSize: 16,flex: 1 }}>{startLabel(node)}</Text>{node.id===from && <Icon name="check" color={c.primary} />}</Pressable>)}</Panel>
  </Page>;
}

import { notify } from '../../lib/notify';
import React, { useEffect, useState } from 'react';
import { Pressable, Switch, Text, TextInput, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { boat, findRoute, originNode, nodes, shipPois } from '@corsica/shared';
import { useBoat } from '../../lib/boat-context';
import { useColors } from '../../theme';
import { Action, Body, Connection, Page, Section, Surface, Title } from '../../components/ui';
import { BoatMap } from './BoatMap';
import { Panel } from '../reservation/components';
import { Icon } from '../../components/Icon';
export default function GuidanceScreen() {
  const { state, destination, setDestination, stepFree, setStepFree, connected, error, refresh, mutate } = useBoat();
  const params = useLocalSearchParams<{ from?: string; place?: string; cabin?: string }>();
  const starts = nodes.filter(node => node.id.includes('-corridor-'));
  const validAnchor = starts.some(node => node.id === params.from);
  const [from, setFrom] = useState(validAnchor ? params.from! : originNode);
  const [choosing, setChoosing] = useState<'origin' | 'destination' | null>(null);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [arrived, setArrived] = useState(false);
  const c = useColors();
  const [targetId, setTargetId] = useState(() => typeof params.cabin === 'string' ? params.cabin : typeof params.place === 'string' ? `poi:${params.place}` : destination ?? 'poi:reception');
  useEffect(() => {
    if (typeof params.cabin === 'string') setTargetId(params.cabin);
    else if (typeof params.place === 'string') setTargetId(`poi:${params.place}`);
    setArrived(false);
  }, [params.cabin, params.place]);
  useEffect(() => { if (validAnchor) { setFrom(params.from!); setArrived(false); } }, [params.from]);
  const cabin = state?.cabins.find(item => item.id === targetId);
  const place = targetId.startsWith('poi:') ? shipPois.find(item => `poi:${item.id}` === targetId && !['access','exit'].includes(item.category)) : undefined;
  const targetNode = cabin?.doorNode ?? (place ? `poi-${place.id}` : null);
  const target = cabin ? `Cabine ${cabin.id}` : place?.label;
  const start = starts.find(node => node.id === from)!;
  const startLabel = (node: typeof start) => `${node.id.endsWith('-1') ? 'Couloir central avant' : node.id.endsWith('-2') ? 'Couloir central arrière' : node.label} · pont ${node.deck}`;
  const blocked = state?.incidents.filter(i => i.active).map(i => i.edgeId) ?? [];
  const route = targetNode ? findRoute(from, targetNode, { stepFree, blockedEdges: blocked }) : null;
  const routeDecks = route ? [...new Set(route.nodeIds.map(id => nodes.find(node => node.id === id)!.deck))] : [];
  const request = state?.requests.find(item => item.cabinId === cabin?.id);
  const owned = !!cabin && !!state?.bookings.some(booking => booking.cabinIds.includes(cabin.id));
  const choices = [
    ...(state?.cabins ?? []).map(item => ({ id: item.id, label: `Cabine ${item.id}`, deck: item.deck })),
    ...shipPois.filter(item => !['access','exit'].includes(item.category)).map(item => ({ id: `poi:${item.id}`, label: item.label, deck: item.deck })),
  ].filter(item => `${item.label} ${item.deck}`.toLocaleLowerCase('fr').includes(query.toLocaleLowerCase('fr')));
  async function signal() { setBusy(true); try { await mutate(`/cabins/${cabin!.id}/opening`); } catch (issue) { notify.alert('Signalement impossible', (issue as Error).message); } finally { setBusy(false); } }
  return <Page withHeader>
    <Title title="Se repérer à bord" subtitle={`${boat.name} · plan de démonstration`} />
    <Connection connected={connected} error={error} retry={() => void refresh()} />
    <Surface>
      <Body muted>{validAnchor && from === params.from ? 'Départ identifié par le lien du repère.' : 'Départ choisi manuellement.'} Position non suivie.</Body>
      {!!params.from && !validAnchor && <Body style={{ color: c.danger }}>Ce repère est inconnu. Choisissez votre point de départ.</Body>}
      <Pressable accessibilityRole="button" accessibilityLabel={`Modifier mon départ : ${startLabel(start)}`} onPress={() => setChoosing('origin')} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="pin" color={c.primary} /><Text style={{ color: c.ink, fontSize: 17, fontWeight: '600', flex: 1 }}>{startLabel(start)}</Text><Icon name="chevron" size={17} color={c.secondary} /></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel="Choisir ma destination" onPress={() => { setQuery(''); setChoosing('destination'); }} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 12 }}><Icon name="compass" color={c.primary} /><Text style={{ color: c.ink, fontSize: 18, fontWeight: '700', flex: 1 }}>{target ?? 'Choisir une destination'}</Text><Icon name="chevron" size={17} color={c.secondary} /></Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><Body>Trajet sans escalier</Body><Switch accessibilityLabel="Trajet sans escalier" value={stepFree} onValueChange={setStepFree} /></View>
    </Surface>
    <Body muted>Trajets et accessibilité simulés, à remplacer par les plans officiels. Les sorties d’évacuation ne font pas partie de ce guidage.</Body>
    {blocked.length > 0 && <Body style={{ color: c.danger }}>Un ascenseur est indisponible. Le trajet tient compte des incidents signalés.</Body>}

    <Section title={route ? 'Votre itinéraire' : 'Aucun trajet compatible'}>{route ? route.instructions.map((instruction, index) => <Body key={`${index}-${instruction}`}>{index + 1}. {instruction}</Body>) : <Body>Choisissez un autre départ ou contactez l’accueil pour être accompagné. Aucun passage par les escaliers n’est proposé si le trajet sans escalier est activé.</Body>}</Section>
    {request ? <Surface><Body>{request.status === 'waiting' ? 'Votre arrivée a été signalée à l’équipage.' : request.status === 'on_the_way' ? 'Un steward est en route dans votre couloir.' : 'Votre cabine a été ouverte dans la démo.'}</Body></Surface> : owned ? <Action title="Je suis devant ma cabine" onPress={() => void signal()} disabled={!!error || !route} busy={busy} /> : route && <Action title={arrived ? 'Vous êtes arrivé à destination' : 'Je suis arrivé à destination'} onPress={() => setArrived(true)} disabled={arrived} />}
    {routeDecks.map(deck => <View key={deck} style={{ gap: 8 }}><Body style={{ fontWeight: '700' }}>Pont {deck}</Body><BoatMap deck={deck} cabins={state?.cabins ?? []} occupied={state?.occupiedCabinIds ?? []} selected={cabin ? [cabin.id] : []} route={route} /></View>)}
    <Panel title={choosing === 'origin' ? 'Votre point de départ' : 'Où souhaitez-vous aller ?'} visible={!!choosing} onClose={() => setChoosing(null)}>
      {choosing === 'origin' ? <><Body muted>Choisissez le repère le plus proche dans le plan de démonstration.</Body>{starts.map(node => <Pressable key={node.id} accessibilityRole="button" accessibilityState={{ selected: node.id === from }} onPress={() => { setFrom(node.id); setArrived(false); setChoosing(null); }} style={{ minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: .5, borderColor: c.line }}><Text style={{ color: c.ink, fontSize: 16, flex: 1 }}>{startLabel(node)}</Text>{node.id === from && <Icon name="check" color={c.primary} />}</Pressable>)}</> : <>
        <TextInput value={query} onChangeText={setQuery} accessibilityLabel="Rechercher une cabine ou un service" placeholder="Restaurant, réception, chien, cabine…" placeholderTextColor={c.secondary} style={{ minHeight: 52, borderRadius: 12, padding: 16, color: c.ink, backgroundColor: c.surface, fontSize: 16 }} />
        {!query && <Body muted>Recherchez un numéro pour retrouver une cabine. Les services sont affichés ci-dessous.</Body>}
        {(query ? choices.slice(0, 60) : choices.filter(item => item.id.startsWith('poi:'))).map(item => <Pressable key={item.id} accessibilityRole="button" onPress={() => { setTargetId(item.id); setDestination(item.id); setArrived(false); setChoosing(null); }} style={{ minHeight: 56, paddingVertical: 12, borderBottomWidth: .5, borderColor: c.line }}><Body>{item.label}</Body><Body muted>Pont {item.deck}</Body></Pressable>)}
        {query && !choices.length && <Body>Aucun lieu trouvé. Essayez un autre nom ou numéro.</Body>}
      </>}
    </Panel>
  </Page>;
}

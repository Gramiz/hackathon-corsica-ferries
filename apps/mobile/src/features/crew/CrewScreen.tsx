import { notify } from '../../lib/notify';
import React, { useState } from 'react';
import { Switch, View } from 'react-native';
import { useReservation } from '../../lib/reservation-context';
import { useBoatData } from '../../lib/boat-context';
import { useColors } from '../../theme';
import { Action, Body, Connection, Page, Section, Surface, Title } from '../../components/ui';
export default function CrewScreen() {
  const { activeSailingId } = useReservation();
  const { state, error, connected, refresh, mutate } = useBoatData('crew', 'CORSICA', activeSailingId);
  const [busy, setBusy] = useState<string | null>(null);
  const c = useColors();
  async function change(path: string, body: object) { setBusy(path); try { await mutate(path, body, 'PATCH'); } catch (e) { notify.alert('Action impossible', (e as Error).message); } finally { setBusy(null); } }
  const requests = state?.requests.filter(r => r.status !== 'opened') ?? [];
  return <Page withHeader><Title title="Équipage" subtitle="Parcours de démonstration" /><Connection connected={connected} error={error} retry={() => void refresh()} /><Section title="Accès à bord">{state?.incidents.map(incident => <Surface key={incident.edgeId}><View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}><View style={{ flex: 1 }}><Body>{incident.label}</Body><Body style={{ color: incident.active ? c.danger : c.success }}>{incident.active ? 'Indisponible' : 'En service'}</Body></View><Switch accessibilityLabel={`${incident.label} indisponible`} value={incident.active} disabled={!!busy || !!error} onValueChange={active => void change(`/crew/incidents/${incident.edgeId}`, { active })} /></View></Surface>)}</Section><Section title={`Ouvertures · ${requests.length} en attente`}>{!requests.length && <Body muted>Aucune ouverture à effectuer. Les arrivées des passagers apparaîtront ici.</Body>}{requests.map(request => <Surface key={request.id}><Body style={{ fontWeight: '600' }}>Pont {request.cabinId[0]} · cabine {request.cabinId}</Body><Body muted>{request.status === 'waiting' ? 'Passager devant la cabine' : 'Vous avez signalé votre départ'}</Body><Action title={request.status === 'waiting' ? 'Indiquer que je suis en route' : 'Marquer la cabine ouverte'} busy={busy === `/crew/requests/${request.id}`} disabled={!!busy || !!error} onPress={() => void change(`/crew/requests/${request.id}`, { status: request.status === 'waiting' ? 'on_the_way' : 'opened' })} /></Surface>)}</Section><Body muted>Les comptes de ce prototype sont publics et réservés à la démonstration. N’utilisez aucune donnée personnelle réelle.</Body></Page>;
}

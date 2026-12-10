import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { formatDate } from '@corsica/shared';
import { Body, Page } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import { useReservation } from '../../lib/reservation-context';
import { useBoat } from '../../lib/boat-context';
import { useColors } from '../../theme';
import { Cta, TextLink } from './IntegrationDemoScreen';

/** Page de validation : récapitule les cabines retenues puis ramène à l'accueil. */
export default function ConfirmationScreen() {
  const c = useColors();
  const { selectionResult, selectionContext, sailing, search } = useReservation();
  const { state, setDestination, stepFree, setStepFree } = useBoat();
  const home = () => router.replace('/');
  if (!selectionResult) return <Page withHeader>
    <Text accessibilityRole="header" style={[st.title, { color: c.ink }]}>Aucune cabine à valider</Text>
    <Body muted>Choisissez d’abord vos cabines sur le plan 3D.</Body>
    <Cta title="Retour à l’accueil" onPress={home} />
  </Page>;
  const cabins = selectionResult.cabinIds.map(id => state?.cabins.find(cabin => cabin.id === id));
  const pmr = search.accessible || stepFree;
  const guide = () => { setDestination(selectionResult.cabinIds[0]!); setStepFree(pmr); router.push('/guidance'); };
  return <Page withHeader>
    <View style={st.head}>
      <View style={[st.check, { backgroundColor: c.accent }]}><Icon name="check" size={40} color={c.onAccent} /></View>
      <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[st.title, { color: c.ink }]}>C’est validé !</Text>
      <Body muted>{selectionResult.cabinIds.length > 1 ? 'Vos cabines sont enregistrées' : 'Votre cabine est enregistrée'} dans votre réservation{selectionContext ? ` ${selectionContext.reservationId}` : ''}.{sailing ? ` ${sailing.departure} → ${sailing.arrival}, ${formatDate(sailing.date)}.` : ''}</Body>
    </View>

    <View style={{ gap: 12 }}>
      {selectionResult.cabinIds.map((id, index) => {
        const cabin = cabins[index];
        return <View key={id} style={[st.cabin, { backgroundColor: c.surface }]}>
          <View style={[st.number, { backgroundColor: c.ink }]}><Text style={st.numberText}>{id}</Text></View>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[st.cabinTitle, { color: c.ink }]}>Cabine {id}</Text>
            <Text style={[st.cabinMeta, { color: c.secondary }]}>{cabin ? `Pont ${cabin.deck} · ${cabin.capacity} couchages · ${cabin.window ? 'avec hublot' : 'intérieure'}` : 'Détails disponibles à bord'}</Text>
          </View>
          {cabin?.accessible && <View style={[st.tag, { backgroundColor: c.muted }]}><Icon name="access" size={16} color={c.ink} /><Text style={[st.tagText, { color: c.ink }]}>PMR</Text></View>}
        </View>;
      })}
    </View>

    <View style={[st.info, { backgroundColor: c.surface }]}>
      <Info icon="key" title="Clé sur votre téléphone" text="Si la cabine est équipée d’une serrure connectée, elle s’ouvrira avec l’application (démonstration)." />
      <Info icon="ticket" title="Rien à payer" text="Les cabines étaient déjà comprises dans votre réservation." />
      {pmr && <Info icon="access" title="Accès adapté" text="Vos trajets à bord passeront par les ascenseurs. Assistance à la réception, pont 6." />}
    </View>

    <View style={st.actions}>
      <Cta title="Retour à l’accueil" onPress={home} />
      <TextLink title="Me guider jusqu’à ma cabine" onPress={guide} />
    </View>
  </Page>;
}
function Info({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  const c = useColors();
  return <View style={st.infoRow}><Icon name={icon} size={22} color={c.ink} /><View style={{ flex: 1, gap: 2 }}><Text style={[st.infoTitle, { color: c.ink }]}>{title}</Text><Text style={[st.cabinMeta, { color: c.secondary }]}>{text}</Text></View></View>;
}
const st = StyleSheet.create({
  head: { alignItems: 'flex-start', gap: 12 },
  check: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 34, fontWeight: '800', letterSpacing: -0.8 },
  cabin: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 18, borderRadius: 18, shadowColor: '#252B6A', shadowOpacity: .08, shadowRadius: 12, shadowOffset: { width: 0, height: 3 } },
  number: { minWidth: 72, height: 56, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  numberText: { color: '#FFED00', fontSize: 20, fontWeight: '800' },
  cabinTitle: { fontSize: 19, fontWeight: '700' },
  cabinMeta: { fontSize: 14, lineHeight: 20 },
  tag: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6 },
  tagText: { fontSize: 13, fontWeight: '700' },
  info: { borderRadius: 18, padding: 20, gap: 18 },
  infoRow: { flexDirection: 'row', gap: 14, alignItems: 'flex-start' },
  infoTitle: { fontSize: 16, fontWeight: '700' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 20 },
});

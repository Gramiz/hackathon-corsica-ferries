import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import type { Sailing } from '@corsica/shared';
import { Icon, type IconName } from '../../components/Icon';
import { Action, Body, Section, Surface } from '../../components/ui';
import { useColors } from '../../theme';
import { beaufort, comfortAdvice, compassPoint, maxOf, seaState, weatherKind, worstSky } from './marine-weather';
import { useMarineWeather } from './use-marine-weather';

// Mêmes teintes que la carte web : bleu (calme), vert (peu agitée), jaune (agitée), rouge (forte).
const tones = {
  light: [{ bg: '#E6F3FB', ink: '#1D5F8F', bar: '#4BA3DA' }, { bg: '#E3F4EB', ink: '#145C3C', bar: '#2E9E6A' }, { bg: '#FFF6DB', ink: '#7A5400', bar: '#E0A100' }, { bg: '#FBE7E9', ink: '#8A1F2C', bar: '#C8384A' }],
  dark: [{ bg: '#16324A', ink: '#9FD2F2', bar: '#4BA3DA' }, { bg: '#173A2A', ink: '#9BE0BC', bar: '#2E9E6A' }, { bg: '#443815', ink: '#FFD76A', bar: '#E0A100' }, { bg: '#47222A', ink: '#FFB3BC', bar: '#E0596A' }],
};
const toneIndex = (level: number) => level <= 1 ? 0 : Math.min(level, 4) - 1;
const useTone = () => { const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'; return (wave: number) => tones[scheme][toneIndex(seaState(wave).level)]!; };
// La liste couvre la nuit : pas de soleil à minuit.
const hourIcon = (code: number, time: string): IconName => {
  const { icon } = weatherKind(code); const hour = Number(time.slice(11, 13));
  if (hour >= 7 && hour < 19) return icon;
  return icon === 'sun' ? 'moon' : icon === 'cloudSun' ? 'cloudMoon' : icon;
};
const one = (value: number) => value.toLocaleString('fr-FR', { maximumFractionDigits: 1 });

/** Bouton rond de la carte : le pictogramme dit le ciel, l'anneau de couleur dit l'état de la mer. */
export function WeatherButton({ sailing, onPress }: { sailing: Sailing; onPress: () => void }) {
  const c = useColors(); const tone = useTone();
  const { forecast, loading } = useMarineWeather(sailing);
  const sky = forecast ? worstSky(forecast.hours) : null;
  const wave = forecast ? maxOf(forecast.hours.map(hour => hour.wave)) : null;
  const label = forecast && wave !== null ? `Météo de la traversée : ${sky?.label ?? 'ciel inconnu'}, mer ${seaState(wave).label.toLowerCase()}. Voir le détail` : loading ? 'Météo en cours de chargement' : 'Météo indisponible. Voir le détail';
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={({ pressed }) => [styles.button, { backgroundColor: c.surface, borderColor: wave === null ? c.line : tone(wave).bar, opacity: pressed ? .65 : 1 }]}>
    {!forecast && loading ? <ActivityIndicator color={c.primary} /> : <Icon name={sky?.icon ?? 'cloud'} color={forecast ? c.primary : c.secondary} size={28} />}
  </Pressable>;
}

/** Contenu du volet météo : état de la mer, mesures, puis heure par heure. */
export function WeatherDetails({ sailing }: { sailing: Sailing }) {
  const c = useColors(); const tone = useTone();
  const { forecast, fetchedAt, loading, failed, reload } = useMarineWeather(sailing);
  if (!forecast) return loading ? <View style={styles.center}><ActivityIndicator color={c.primary} /><Body muted>Chargement des prévisions…</Body></View>
    : <><Body muted>Prévisions indisponibles : vérifiez votre connexion.</Body><Action title="Réessayer" onPress={reload} /></>;
  const { hours, forCrossing, partial } = forecast;
  const wave = maxOf(hours.map(hour => hour.wave)) ?? 0;
  const wind = maxOf(hours.map(hour => hour.wind));
  const gusts = maxOf(hours.map(hour => hour.gusts));
  const water = maxOf(hours.map(hour => hour.sea));
  const airs = hours.flatMap(hour => hour.air === null ? [] : [hour.air]);
  const state = seaState(wave); const colors = tone(wave); const sky = worstSky(hours);
  const windiest = hours.reduce((best, hour) => (hour.wind ?? -1) > (best.wind ?? -1) ? hour : best, hours[0]!);
  const highest = hours.reduce((best, hour) => (hour.wave ?? -1) > (best.wave ?? -1) ? hour : best, hours[0]!);
  const fact = (icon: IconName, label: string, value: string, extra?: string) => <Surface style={styles.fact}>
    <View style={styles.factHead}><Icon name={icon} color={c.secondary} size={16} /><Text style={{ color: c.secondary, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>{label}</Text></View>
    <Text style={{ color: c.ink, fontSize: 18, fontWeight: '800' }}>{value}</Text>
    {!!extra && <Text style={{ color: c.secondary, fontSize: 13 }}>{extra}</Text>}
  </Surface>;
  return <>
    <Body muted>{forCrossing ? `${sailing.departure} → ${sailing.arrival}, pendant la traversée` : 'Traversée encore trop lointaine : voici les conditions actuelles en mer.'}</Body>
    <View accessible style={[styles.state, { backgroundColor: colors.bg }]}>
      <View style={styles.stateHead}><Icon name={sky?.icon ?? 'cloud'} color={colors.ink} size={40} />
        <View style={{ flex: 1, gap: 2 }}><Text style={{ color: colors.ink, fontSize: 24, fontWeight: '800' }}>Mer {state.label.toLowerCase()}</Text><Text style={{ color: colors.ink, fontSize: 15, fontWeight: '600' }}>{sky?.label ?? 'Ciel inconnu'}</Text></View></View>
      <Text style={{ color: colors.ink, fontSize: 15, lineHeight: 21 }}>{comfortAdvice(state.level)}</Text>
    </View>
    <View style={styles.facts}>
      {fact('waves', 'Vagues', `jusqu’à ${one(wave)} m`, [highest.period === null ? '' : `période ${Math.round(highest.period)} s`, highest.waveDirection === null ? '' : `de ${compassPoint(highest.waveDirection)}`].filter(Boolean).join(' · '))}
      {fact('wind', 'Vent', wind === null ? '—' : `${Math.round(wind)} nœuds ${windiest.windDirection === null ? '' : compassPoint(windiest.windDirection)}`, wind === null ? undefined : `force ${beaufort(wind)}${gusts === null ? '' : ` · rafales ${Math.round(gusts)}`}`)}
      {fact('thermometer', 'Air', !airs.length ? '—' : Math.round(Math.min(...airs)) === Math.round(Math.max(...airs)) ? `${Math.round(airs[0]!)} °C` : `${Math.round(Math.min(...airs))} à ${Math.round(Math.max(...airs))} °C`)}
      {fact('water', 'Eau', water === null ? '—' : `${one(water)} °C`)}
    </View>
    <Section title="Heure par heure">
      <Surface style={{ gap: 0, paddingVertical: 6 }}>{hours.map((hour, index) => <View key={hour.time} accessible style={[styles.hour, { borderColor: c.line, borderTopWidth: index ? StyleSheet.hairlineWidth : 0 }]}>
        <Text style={{ minWidth: 38, color: c.ink, fontSize: 15, fontWeight: '700', fontVariant: ['tabular-nums'] }}>{hour.time.slice(11, 13)} h</Text>
        {hour.code === null ? <View style={{ width: 22 }} /> : <Icon name={hourIcon(hour.code, hour.time)} color={c.primary} size={22} />}
        <Text style={{ minWidth: 36, color: c.secondary, fontSize: 14 }}>{hour.air === null ? '—' : `${Math.round(hour.air)}°`}</Text>
        <Text style={{ minWidth: 70, color: c.secondary, fontSize: 14 }}>{hour.wind === null ? '—' : `${Math.round(hour.wind)} nd ${hour.windDirection === null ? '' : compassPoint(hour.windDirection)}`}</Text>
        <View style={[styles.track, { backgroundColor: c.background }]}><View style={{ height: 8, borderRadius: 4, width: `${Math.max(6, (hour.wave ?? 0) / Math.max(1, wave) * 100)}%`, backgroundColor: tone(hour.wave ?? 0).bar }} /></View>
        <Text style={{ minWidth: 40, textAlign: 'right', color: c.ink, fontSize: 14, fontWeight: '600' }}>{hour.wave === null ? '—' : `${one(hour.wave)} m`}</Text>
      </View>)}</Surface>
    </Section>
    {partial && <Body muted>Les prévisions s’arrêtent à {hours[hours.length - 1]!.time.slice(11, 13)} h : le reste s’affinera à l’approche du départ.</Body>}
    {failed && <><Body muted>Actualisation impossible : voici les dernières prévisions gardées sur ce téléphone.</Body><Action title="Réessayer" secondary onPress={reload} /></>}
    <Text style={{ color: c.secondary, fontSize: 12 }}>Prévisions Open-Meteo au milieu de la route{fetchedAt ? ` · mises à jour le ${new Date(fetchedAt).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}.</Text>
  </>;
}
const styles = StyleSheet.create({
  button: { width: 56, height: 56, borderRadius: 28, borderWidth: 3, alignItems: 'center', justifyContent: 'center', shadowColor: '#0A153D', shadowOpacity: .12, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  center: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  state: { borderRadius: 16, padding: 18, gap: 12 }, stateHead: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 }, fact: { flexGrow: 1, flexBasis: '45%', padding: 14, gap: 6 },
  factHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  hour: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
});

import React, { useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '../../components/DateField';
import { router } from 'expo-router';
import { formatDate, localDate, passengerLabel, ports, vehicleLabels, type VehicleType } from '@corsica/shared';
import { useReservation } from '../../lib/reservation-context';
import { useColors } from '../../theme';
import { Action, Body } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { Counter, FieldRow, Panel } from './components';

type Editor = 'departure' | 'arrival' | 'date' | 'people' | 'vehicle' | 'access' | null;
export default function SearchScreen() {
  const c = useColors();
  const { search, updateSearch } = useReservation();
  const [editor, setEditor] = useState<Editor>(null);
  const [query, setQuery] = useState('');
  const [date, setDate] = useState(new Date(`${search.date}T12:00:00`));
  const [error, setError] = useState('');
  const island = (port: string) => !['Toulon', 'Nice'].includes(port);
  const candidates = ports.filter(port => port.toLowerCase().includes(query.toLowerCase()) && (editor !== 'arrival' || island(port) !== island(search.departure)));
  function open(next: Editor) { setQuery(''); setDate(new Date(`${search.date}T12:00:00`)); setEditor(next); }
  function go() {
    if (search.departure === search.arrival) { setError('Choisissez deux ports différents.'); return; }
    if (search.adults + search.children + search.babies > 9) { setError('Un billet accueille jusqu’à 9 voyageurs. Créez un groupe pour plusieurs billets.'); return; }
    setError(''); router.push('/sailings');
  }
  const titles: Record<Exclude<Editor, null>, string> = { departure: 'Votre port de départ', arrival: 'Votre destination', date: 'Quand partez-vous ?', people: 'Qui voyage ?', vehicle: 'Votre véhicule', access: 'Vos besoins à bord' };
  return <SafeAreaView style={{ flex: 1, backgroundColor: c.background }} edges={['top', 'left', 'right']}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, gap: 24, paddingBottom: 36,maxWidth: 760,width: '100%',alignSelf: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><Icon name="ferry" size={27} color={c.primary} /><Text style={{ color: c.ink, fontSize: 20, fontWeight: '700' }}>Corsica Ferries</Text></View><View style={{ backgroundColor: c.accent, borderRadius: 8, paddingVertical: 6, paddingHorizontal: 10 }}><Text style={{ color: c.onAccent, fontSize: 12, fontWeight: '700' }}>DÉMO</Text></View></View>
      <View style={{ gap: 8 }}><Text accessibilityRole="header" style={{ color: c.ink, fontSize: 36, lineHeight: 41, fontWeight: '700', letterSpacing: -1 }}>Votre prochaine{ '\n' }traversée.</Text><Body muted>Le voyage commence par une cabine à vous.</Body></View>
      <View style={{ backgroundColor: c.surface, paddingHorizontal: 18, borderRadius: 20 }}>
        <View><FieldRow icon="pin" label="Départ" value={search.departure} onPress={() => open('departure')} /><FieldRow icon="pin" label="Arrivée" value={search.arrival} onPress={() => open('arrival')} /><Pressable accessibilityRole="button" accessibilityLabel="Inverser le départ et l’arrivée" onPress={() => updateSearch({ departure: search.arrival, arrival: search.departure })} style={{ position: 'absolute', right: 12, top: 60, minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: c.background, borderRadius: 24 }}><Icon name="swap" color={c.primary} /></Pressable></View>
        <FieldRow icon="calendar" label="Date · aller simple" value={formatDate(search.date)} onPress={() => open('date')} />
        <FieldRow icon="people" label="Voyageurs" value={passengerLabel(search)} onPress={() => open('people')} />
        <FieldRow icon="car" label="Véhicule" value={vehicleLabels[search.vehicle]} onPress={() => open('vehicle')} last />
      </View>
      <View style={{ gap: 16 }}><View style={styles.switchRow}><View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flex: 1 }}><Icon name="bed" color={c.secondary} /><Body>Voyager en cabine</Body></View><Switch accessibilityLabel="Voyager en cabine" value={search.wantsCabin} onValueChange={wantsCabin => updateSearch({ wantsCabin, accessible: wantsCabin && search.accessible })} /></View>
        <Pressable onPress={() => open('access')} accessibilityRole="button" style={styles.switchRow}><View style={{ flexDirection: 'row', gap: 12, flex: 1 }}><Icon name="access" color={c.secondary} /><Body>{search.accessible ? 'Cabine adaptée demandée' : 'Besoins d’accessibilité'}</Body></View><Icon name="chevron" size={16} color={c.secondary} /></Pressable>
      </View>
      {!!error && <Text accessibilityRole="alert" style={{ color: c.danger, fontSize: 15 }}>{error}</Text>}
      <Action title="Voir les traversées" onPress={go} />
      <Pressable onPress={() => router.navigate(Platform.OS==='web' ? '/integration-demo' : '/trip')} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', alignItems: 'center' }}><Text style={{ color: c.primary, fontWeight: '600', fontSize: 16 }}>J’ai déjà une réservation</Text></Pressable>
      <Text style={{ color: c.secondary, fontSize: 12, lineHeight: 18, textAlign: 'center' }}>Traversées, tarifs et équipements fictifs.{ '\n' }La démo propose un aller simple sur le Mega Serena.</Text>
    </ScrollView>
    <Panel title={editor ? titles[editor] : ''} visible={!!editor} onClose={() => setEditor(null)} footer={<Action title="Terminé" onPress={() => { if (editor === 'date') updateSearch({ date: localDate(date) }); setEditor(null); }} />}>
      {(editor === 'departure' || editor === 'arrival') && <><TextInput accessibilityLabel="Rechercher un port" placeholder="Rechercher un port" placeholderTextColor={c.secondary} value={query} onChangeText={setQuery} autoCorrect={false} style={{ color: c.ink, backgroundColor: c.surface, minHeight: 54, borderRadius: 12, padding: 16, fontSize: 17 }} />{candidates.map(port => <Pressable key={port} accessibilityRole="button" onPress={() => {
        if (editor === 'departure') updateSearch({ departure: port, arrival: island(port) === island(search.arrival) ? (island(port) ? 'Toulon' : 'Bastia') : search.arrival });
        else updateSearch({ arrival: port });
        setEditor(null);
      }} style={{ minHeight: 62, flexDirection: 'row', gap: 16, alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}><Icon name="pin" color={c.secondary} /><View style={{ flex: 1 }}><Body style={{ fontWeight: '600' }}>{port}</Body><Text style={{ color: c.secondary, fontSize: 13 }}>{island(port) ? 'Corse' : 'Continent'}</Text></View>{search[editor] === port && <Icon name="check" color={c.primary} />}</Pressable>)}{!candidates.length && <Body muted>Aucun port ne correspond à cette recherche.</Body>}</>}
      {editor === 'date' && <DateTimePicker value={date} mode="date" display={Platform.OS === 'ios' ? 'inline' : 'default'} minimumDate={new Date()} locale="fr-FR" accentColor={c.primary} onChange={(event, next) => { if (next) setDate(next); if (Platform.OS === 'android') { if (event.type === 'set' && next) updateSearch({ date: localDate(next) }); setEditor(null); } }} />}
      {editor === 'people' && <><Counter label="Adultes" detail="12 ans et plus" min={1} value={search.adults} max={9 - search.children - search.babies} onChange={adults => updateSearch({ adults })} /><Counter label="Enfants" detail="4 à 11 ans" value={search.children} max={9 - search.adults - search.babies} onChange={children => updateSearch({ children })} /><Counter label="Bébés" detail="Moins de 4 ans" value={search.babies} max={9 - search.adults - search.children} onChange={babies => updateSearch({ babies })} /><Counter label="Animaux" detail="Transport de démonstration" max={4} value={search.pets} onChange={pets => updateSearch({ pets })} /><Body muted>Jusqu’à 9 voyageurs et un véhicule par billet.</Body></>}
      {editor === 'vehicle' && <>{(Object.keys(vehicleLabels) as VehicleType[]).map(vehicle => <Pressable key={vehicle} accessibilityRole="radio" accessibilityState={{ checked: search.vehicle === vehicle }} onPress={() => updateSearch({ vehicle })} style={{ minHeight: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}><Body>{vehicleLabels[vehicle]}</Body>{search.vehicle === vehicle && <Icon name="check" color={c.primary} />}</Pressable>)}{['car','van'].includes(search.vehicle) && <><Body style={{ fontWeight: '600', marginTop: 16 }}>Gabarit du véhicule</Body><Body muted>Inclure le coffre de toit et le porte-vélos. Ces dimensions seront à confirmer avant l’embarquement réel.</Body>{['Moins de 4 m','4,01 à 5 m','Plus de 5 m'].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: search.vehicleLength === value }} onPress={() => updateSearch({ vehicleLength: value })} style={{ minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Body>{value}</Body>{search.vehicleLength === value && <Icon name="check" color={c.primary} />}</Pressable>)}{['Moins de 1,90 m','1,91 à 2,40 m','Plus de 2,40 m'].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: search.vehicleHeight === value }} onPress={() => updateSearch({ vehicleHeight: value })} style={{ minHeight: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Body>{value}</Body>{search.vehicleHeight === value && <Icon name="check" color={c.primary} />}</Pressable>)}</>}<Body muted>Plusieurs véhicules ? Chaque billet peut ensuite rejoindre votre groupe.</Body></>}
      {editor === 'access' && <><View style={styles.switchRow}><View style={{ flex: 1, gap: 6 }}><Body style={{ fontWeight: '600' }}>Une cabine adaptée</Body><Body muted>Afficher les cabines signalées comme adaptées dans les données de démo.</Body></View><Switch accessibilityLabel="Demander une cabine adaptée" value={search.accessible} onValueChange={accessible => updateSearch({ accessible, wantsCabin: accessible || search.wantsCabin })} /></View><Body muted>Le guidage sans escalier se règle également depuis votre voyage. Les équipements et passages devront être confirmés avec la compagnie.</Body></>}
    </Panel>
  </SafeAreaView>;
}
const styles = StyleSheet.create({ switchRow: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 } });

import { useEffect } from 'react';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { parseScan, type GuideTarget } from '@corsica/shared';
import { useNativeMap } from '../lib/native-map-context';

/** External QR and ticket links return to the persistent map tab. */
export default function GuidanceEntry() {
  const params = useLocalSearchParams<{ depart?: string; cabin?: string; place?: string; vers?: string }>();
  const { scan, chooseTarget } = useNativeMap();
  useEffect(() => {
    if (params.depart) scan(parseScan(params.depart));
    const raw = params.vers?.split(':');
    if (raw?.[1] && (raw[0] === 'cabin' || raw[0] === 'poi')) chooseTarget({ kind: raw[0], id: raw[1] } as GuideTarget);
    else if (params.cabin) chooseTarget({ kind: 'cabin', id: params.cabin });
    else if (params.place) chooseTarget({ kind: 'poi', id: params.place });
  }, [params.depart, params.cabin, params.place, params.vers, scan, chooseTarget]);
  return <Redirect href="/" />;
}

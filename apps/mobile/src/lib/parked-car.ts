import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Emplacement lu sur le QR code collé dans le garage (données de démonstration). */
export interface ParkedCar { deck: string; zone: string; spot: string; savedAt: string; }

const key = 'parked-car';
// Le QR code d'un garage encode son emplacement : un nouveau navire n'a qu'à imprimer ses propres codes.
const demoScan: Omit<ParkedCar, 'savedAt'> = { deck: '3', zone: 'Garage · côté bâbord', spot: 'Allée B · place 12' };

export function useParkedCar() {
  const [car, setCar] = useState<ParkedCar | null>(null);
  const [scanning, setScanning] = useState(false);
  useEffect(() => {
    void AsyncStorage.getItem(key).then(value => { if (value) setCar(JSON.parse(value) as ParkedCar); }).catch(() => undefined);
  }, []);
  const scan = useCallback(() => {
    setScanning(true);
    // Lecture simulée : en production, le scanner de l'appareil fournit le contenu du QR code.
    setTimeout(() => {
      const next = { ...demoScan, savedAt: new Date().toISOString() };
      setCar(next); setScanning(false);
      void AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => undefined);
    }, 900);
  }, []);
  const clear = useCallback(() => { setCar(null); void AsyncStorage.removeItem(key).catch(() => undefined); }, []);
  return { car, scanning, scan, clear };
}

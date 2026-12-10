import { useEffect, useRef, useState } from 'react';
import { StepDetector, TurnDetector } from '@corsica/shared';

// Capteurs du téléphone (web) : accéléromètre → pas, gyroscope → virages. Rien n'est envoyé :
// les mesures restent dans le navigateur. Sur iPhone, l'accès se demande depuis un geste
// (bouton) et exige HTTPS. Sans capteur (ordinateur), un mode simulation fait marcher un passager.
export type TrackingMode = 'off' | 'sensors' | 'simulation';
export type SensorSupport = 'unknown' | 'available' | 'denied' | 'missing' | 'insecure';

type MotionPermission = { requestPermission?: () => Promise<'granted' | 'denied'> };
export async function requestMotionAccess(): Promise<SensorSupport> {
  if (typeof window === 'undefined' || !('DeviceMotionEvent' in window)) return 'missing';
  if (!window.isSecureContext) return 'insecure';
  const request = (window.DeviceMotionEvent as unknown as MotionPermission).requestPermission;
  if (typeof request === 'function') {
    try { return (await request()) === 'granted' ? 'available' : 'denied'; } catch { return 'denied'; }
  }
  return 'available';
}

export function useStepTracking(mode: TrackingMode, handlers: { onStep: () => void; onTurn: (degrees: number) => void; onSilent: () => void }) {
  const latest = useRef(handlers); latest.current = handlers;
  const [steps, setSteps] = useState(0);
  useEffect(() => {
    setSteps(0);
    if (mode === 'simulation') {
      // Passager virtuel : un pas toutes les 0,55 s.
      const timer = setInterval(() => { setSteps(count => count + 1); latest.current.onStep(); }, 550);
      return () => clearInterval(timer);
    }
    if (mode !== 'sensors') return;
    const stepDetector = new StepDetector(); const turnDetector = new TurnDetector();
    let received = false;
    const motion = (event: DeviceMotionEvent) => {
      const a = event.accelerationIncludingGravity; if (!a || a.x === null || a.y === null || a.z === null) return;
      received = true;
      const at = event.timeStamp || performance.now();
      if (stepDetector.push(Math.hypot(a.x, a.y, a.z), at)) { setSteps(count => count + 1); latest.current.onStep(); }
      // Rotation autour de l'axe vertical : téléphone tenu devant soi, l'écran vers le haut ou incliné.
      const rate = event.rotationRate?.alpha;
      if (typeof rate === 'number') { const turned = turnDetector.push(rate, at); if (turned !== null) latest.current.onTurn(turned); }
    };
    window.addEventListener('devicemotion', motion);
    // Un ordinateur déclare l'API sans jamais envoyer de mesure.
    const check = setTimeout(() => { if (!received) latest.current.onSilent(); }, 2500);
    return () => { window.removeEventListener('devicemotion', motion); clearTimeout(check); };
  }, [mode]);
  return steps;
}

import { useEffect } from 'react';
import { AppState } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

// Retour haptique et luminosité demandent une app recompilée. Sur un ancien binaire (ou le web),
// ils ne font rien au lieu de faire planter l'écran à l'import.
const haptics = requireOptionalNativeModule('ExpoHaptics') ? require('expo-haptics') as typeof import('expo-haptics') : null;
const brightness = requireOptionalNativeModule('ExpoBrightness') ? require('expo-brightness') as typeof import('expo-brightness') : null;
const ignore = () => undefined;

export function tapHaptic() {
  void haptics?.impactAsync(haptics.ImpactFeedbackStyle.Medium).catch(ignore);
}

/** Écran au maximum tant que `active`, puis réglage d'origine : fermeture, sortie de l'app, démontage. */
export function useMaxBrightness(active: boolean) {
  useEffect(() => {
    if (!active || !brightness) return;
    const screen = brightness;
    let previous: number | null = null; let released = false;
    const raise = async () => {
      const current = await screen.getBrightnessAsync();
      if (released) return;
      previous ??= current;
      await screen.setBrightnessAsync(1);
    };
    const restore = () => { if (previous !== null) void screen.setBrightnessAsync(previous).catch(ignore); };
    void raise().catch(ignore);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void raise().catch(ignore); else restore(); });
    return () => { released = true; subscription.remove(); restore(); };
  }, [active]);
}

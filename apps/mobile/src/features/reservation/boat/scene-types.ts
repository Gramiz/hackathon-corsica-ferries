import type { Cabin,ShipDeckId } from '@corsica/shared';
import type { BoatView } from './boat-view';
import type { GuideOverlayData } from './GuideOverlay';
export type BoatSceneProps = {
  /** Native launch overlay waits until the actual scene has rendered. */
  onReady?: () => void;
  deckId: ShipDeckId; cabins: Cabin[]; occupied: string[]; selected: string[];
  compatible: string[]; view: BoatView; onView: (view: BoatView) => void;
  onSelect: (id: string) => void; dark: boolean; night?: boolean; exploded: boolean;
  selectedPoi: string | null; onSelectPoi: (id: string) => void;
  /** Cabines des proches (groupe ou dossier lié) → initiales, affichées en violet. */
  relatives?: Record<string, string>;
  /** Cabines libres voisines proposées, en surbrillance pulsée. */
  highlight?: string[];
  /** Guidage : trajet, position et destination sur le pont affiché, places des garages. */
  guide?: GuideOverlayData | null;
  /** Pause route effects when the native map is not the active screen. */
  animateGuide?: boolean;
  /** Clic directement sur un pont dans la 3D. */
  onSelectDeck?: (deckId: ShipDeckId) => void;
  padding: { top: number; bottom: number; fitBottom: number; left?: number; right?: number; spanX?: number; spanY?: number }; reduceMotion: boolean;
};

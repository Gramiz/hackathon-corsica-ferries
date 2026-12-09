import type { Cabin,ShipDeckId } from '@corsica/shared';
import type { BoatView } from './boat-view';
export type BoatSceneProps = {
  deckId: ShipDeckId; cabins: Cabin[]; occupied: string[]; selected: string[];
  compatible: string[]; view: BoatView; onView: (view: BoatView) => void;
  onSelect: (id: string) => void; dark: boolean; night?: boolean; exploded: boolean;
  selectedPoi: string | null; onSelectPoi: (id: string) => void;
  padding: { top: number; bottom: number; fitBottom: number; left?: number; right?: number; spanX?: number; spanY?: number }; reduceMotion: boolean;
};

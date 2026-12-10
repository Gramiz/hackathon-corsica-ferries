import React, { createContext, useContext, useState } from 'react';
import { contextSelectionIssue, defaultSearch, type CabinSelectionContext, type CabinSelectionResult, type JourneySearch, type Sailing } from '@corsica/shared';

// Choix de cabines en cours : le contexte vient du moteur de réservation (GET /selection/contexts/:ref).
type ReservationContextValue = {
  search: JourneySearch;
  sailing: Sailing | null;
  selected: string[];
  setSelected: React.Dispatch<React.SetStateAction<string[]>>;
  selectionContext: CabinSelectionContext | null;
  selectionResult: CabinSelectionResult | null;
  openSelection: (context: CabinSelectionContext) => void;
  acceptSelection: (result: CabinSelectionResult) => void;
  closeSelection: () => void;
};
const ReservationContext = createContext<ReservationContextValue | null>(null);
export function ReservationProvider({ children }: { children: React.ReactNode }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [selectionContext, setSelectionContext] = useState<CabinSelectionContext | null>(null);
  const [selectionResult, setSelectionResult] = useState<CabinSelectionResult | null>(null);
  const openSelection = (context: CabinSelectionContext) => {
    setSelected(context.readOnly ? [] : [...(context.currentCabinIds ?? [])].slice(0, context.requiredCabinCount));
    setSelectionContext(context); setSelectionResult(null);
  };
  const acceptSelection = (result: CabinSelectionResult) => {
    const context = selectionContext;
    if (!context || result.contextId !== context.contextId || result.reservationId !== context.reservationId || result.sailingId !== context.journey.sailing.id || result.vesselId !== context.journey.sailing.vesselId) throw new Error('Cette sélection ne correspond plus à la réservation ouverte.');
    const issue = contextSelectionIssue(context, result.cabinIds);
    if (issue) throw new Error(issue);
    setSelected(result.cabinIds); setSelectionResult(result);
  };
  return <ReservationContext.Provider value={{
    search: selectionContext?.journey.search ?? defaultSearch(), sailing: selectionContext?.journey.sailing ?? null,
    selected, setSelected, selectionContext, selectionResult, openSelection, acceptSelection,
    closeSelection: () => { setSelectionContext(null); setSelected([]); },
  }}>{children}</ReservationContext.Provider>;
}
export function useReservation() { const value = useContext(ReservationContext); if (!value) throw new Error('ReservationProvider manquant'); return value; }

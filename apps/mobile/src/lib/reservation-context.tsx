import React, { createContext, useContext, useState } from 'react';
import { defaultSearch, type JourneySearch, type Sailing, type CabinSelectionContext, type CabinSelectionResult, contextSelectionIssue } from '@corsica/shared';

type ReservationContextValue = {
  search: JourneySearch;
  updateSearch: (patch: Partial<JourneySearch>) => void;
  sailing: Sailing | null;
  chooseSailing: (sailing: Sailing) => void;
  selected: string[];
  setSelected: React.Dispatch<React.SetStateAction<string[]>>;
  activeSailingId: string;
  setActiveSailingId: (id: string) => void;
  reset: () => void;
  selectionContext: CabinSelectionContext | null;
  selectionResult: CabinSelectionResult | null;
  openSelection: (context: CabinSelectionContext) => void;
  acceptSelection: (result: CabinSelectionResult) => void;
  continueReservation: () => void;
};
const ReservationContext = createContext<ReservationContextValue | null>(null);
export function ReservationProvider({ children }: { children: React.ReactNode }) {
  const [search, setSearch] = useState(defaultSearch);
  const [sailing, setSailing] = useState<Sailing | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeSailingId, setActiveSailingId] = useState('legacy');
  const [selectionContext,setSelectionContext] = useState<CabinSelectionContext | null>(null);
  const [selectionResult,setSelectionResult] = useState<CabinSelectionResult | null>(null);
  const updateSearch = (patch: Partial<JourneySearch>) => { setSearch(s => ({ ...s, ...patch })); setSailing(null); setSelected([]); setSelectionContext(null); setSelectionResult(null); };
  const chooseSailing = (next: Sailing) => { setSailing(next); setActiveSailingId(next.id); setSelected([]); setSelectionContext(null); setSelectionResult(null); };
  const openSelection = (context: CabinSelectionContext) => {
    setSearch({ ...context.journey.search }); setSailing(context.journey.sailing); setActiveSailingId(context.journey.sailing.id);
    setSelected([]); setSelectionContext(context); setSelectionResult(null);
  };
  const acceptSelection = (result: CabinSelectionResult) => {
    if (!selectionContext || result.contextId!==selectionContext.contextId || result.reservationId!==selectionContext.reservationId || result.sailingId!==selectionContext.journey.sailing.id || result.vesselId!==selectionContext.journey.sailing.vesselId) throw new Error('Cette sélection ne correspond plus à la réservation ouverte.');
    const issue = contextSelectionIssue(selectionContext, result.cabinIds);
    if (issue) throw new Error(issue);
    setSelected(result.cabinIds); setSelectionResult(result);
  };
  return <ReservationContext.Provider value={{ search,updateSearch,sailing,chooseSailing,selected,setSelected,activeSailingId,setActiveSailingId,selectionContext,selectionResult,openSelection,acceptSelection,
    continueReservation: () => setSelectionContext(null),reset: () => { setSelected([]); setSailing(null); setSelectionContext(null); setSelectionResult(null); } }}>{children}</ReservationContext.Provider>;
}
export function useReservation() { const value = useContext(ReservationContext); if (!value) throw new Error('ReservationProvider manquant'); return value; }

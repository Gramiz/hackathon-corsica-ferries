import React, { createContext, useContext, useState } from 'react';
import { defaultSearch, type JourneySearch, type Sailing } from '@corsica/shared';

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
};
const ReservationContext = createContext<ReservationContextValue | null>(null);
export function ReservationProvider({ children }: { children: React.ReactNode }) {
  const [search, setSearch] = useState(defaultSearch);
  const [sailing, setSailing] = useState<Sailing | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [activeSailingId, setActiveSailingId] = useState('legacy');
  const updateSearch = (patch: Partial<JourneySearch>) => { setSearch(s => ({ ...s, ...patch })); setSailing(null); setSelected([]); };
  const chooseSailing = (next: Sailing) => { setSailing(next); setActiveSailingId(next.id); setSelected([]); };
  return <ReservationContext.Provider value={{ search, updateSearch, sailing, chooseSailing, selected, setSelected, activeSailingId, setActiveSailingId, reset: () => { setSelected([]); setSailing(null); } }}>{children}</ReservationContext.Provider>;
}
export function useReservation() { const value = useContext(ReservationContext); if (!value) throw new Error('ReservationProvider manquant'); return value; }

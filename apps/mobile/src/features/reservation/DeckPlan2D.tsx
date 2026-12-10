import React, { useEffect, useLayoutEffect, useRef } from 'react';
import type { Cabin } from '@corsica/shared';
import { cabinState, type CabinState } from './boat/CabinMeshes';

// Plan 2D (web) d'un pont : mêmes états et couleurs que la 3D, chaque cabine est un
// bouton accessible au clavier. Horizontal sur grand écran, vertical (proue en haut) sur téléphone.
const stateLabel: Record<CabinState, string> = { selected: 'sélectionnée', group: 'cabine d’un proche', taken: 'déjà réservée', filtered: 'hors de vos filtres', pmr: 'libre, adaptée PMR', free: 'libre' };
const hull = 'M 16 1 L 850 1 Q 995 6 1042 90 Q 995 174 850 179 L 16 179 Q 4 179 4 167 L 4 13 Q 4 1 16 1 Z';

export function DeckPlan2D({ cabins, deck, selected, occupied, compatible, relatives, highlight, owners, vertical, zoom, focusId, onCabin }: {
  cabins: Cabin[]; deck: string; selected: Set<string>; occupied: Set<string>; compatible: Set<string>;
  relatives: Map<string, string>; highlight: Set<string>; owners: Map<string, string>;
  vertical: boolean; zoom: number; focusId: string | null; onCabin: (id: string) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const width = vertical ? 208 : 1066; const height = vertical ? 1066 : 208;
  // Défilement horizontal à la molette sur le plan horizontal.
  useEffect(() => {
    const node = scroller.current; if (!node || vertical) return;
    const wheel = (event: WheelEvent) => { if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; node.scrollLeft += event.deltaY; event.preventDefault(); };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [vertical]);
  // À l'ouverture d'un pont : on centre la cabine ajoutée ou focalisée, sinon la sélection, sinon les proches.
  const framed = useRef('');
  const selectionKey = [...selected].join(','); const lastSelection = useRef(selectionKey);
  useLayoutEffect(() => {
    const node = scroller.current; if (!node) return;
    const frame = `${deck}:${vertical}:${zoom}`; const fresh = framed.current !== frame; framed.current = frame;
    const before = lastSelection.current.split(','); lastSelection.current = selectionKey;
    // Une cabine qui vient d'entrer dans la sélection (proposition de voisines) passe avant le reste.
    const added = [...selected].find(id => !before.includes(id) && cabins.some(cabin => cabin.id === id));
    const target = added ?? focusId ?? [...selected].find(id => cabins.some(cabin => cabin.id === id)) ?? [...relatives.keys()].find(id => cabins.some(cabin => cabin.id === id))
      // Filtre actif (PMR, vue mer) : on montre la première cabine qui y répond.
      ?? (cabins.some(cabin => !compatible.has(cabin.id)) ? cabins.find(cabin => compatible.has(cabin.id) && !occupied.has(cabin.id))?.id : undefined);
    const element = target ? node.querySelector<SVGGElement>(`[data-cabin="${target}"]`) : null;
    if (element) {
      // Une cabine déjà visible (celle qu'on vient de toucher) ne fait pas bouger le plan.
      const box = element.getBoundingClientRect(); const view = node.getBoundingClientRect();
      const visible = box.left >= view.left && box.right <= view.right && box.top >= view.top && box.bottom <= view.bottom;
      if (!visible) element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' });
    }
    else if (!fresh) return;
    else if (vertical) node.scrollTop = (node.scrollHeight - node.clientHeight) / 2; else node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
  }, [deck, vertical, zoom, focusId, selectionKey, compatible]);
  return <div ref={scroller} className={`plan-scroll ${vertical ? 'plan-scroll--vertical' : ''}`} role="group" aria-label={`Plan du pont ${deck}`}>
    <svg className="plan-svg" viewBox={vertical ? '-14 -12 208 1066' : '-12 -14 1066 208'} width={width * zoom} height={height * zoom}>
      <g transform={vertical ? 'translate(0 1042) rotate(-90)' : undefined}>
        <path d={hull} className="plan-hull" />
        <text className="plan-bow" x={1000} y={92} transform={vertical ? 'rotate(90 1000 90)' : undefined}>AVANT</text>
        <text className="plan-bow" x={40} y={92} transform={vertical ? 'rotate(90 40 90)' : undefined}>ARRIÈRE</text>
        {cabins.map(cabin => {
          const state = cabinState(cabin, { selected, relatives, occupied, compatible });
          const cx = cabin.x + cabin.width / 2; const cy = cabin.y + cabin.height / 2;
          const initials = relatives.get(cabin.id);
          const pulse = highlight.has(cabin.id) && (state === 'free' || state === 'pmr');
          const owner = owners.get(cabin.id);
          const label = `Cabine ${cabin.id}, ${stateLabel[state]}${owner ? ` (${owner})` : ''}${cabin.window ? ', avec hublot' : ''}${cabin.accessible && state !== 'pmr' ? ', adaptée PMR' : ''}${pulse ? ', voisine proposée' : ''}`;
          const actionable = state === 'free' || state === 'pmr' || state === 'selected';
          return <g key={cabin.id} data-cabin={cabin.id} className={`plan-cabin plan-cabin--${state} ${pulse ? 'plan-cabin--pulse' : ''} ${focusId === cabin.id ? 'plan-cabin--focus' : ''}`}
            role="button" tabIndex={0} aria-label={label} aria-pressed={state === 'selected'} aria-disabled={!actionable}
            onClick={() => onCabin(cabin.id)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onCabin(cabin.id); } }}>
            <title>{label}</title>
            <rect x={cabin.x + .3} y={cabin.y + .3} width={cabin.width - .6} height={cabin.height - .6} rx={1.6} />
            <g transform={vertical ? `rotate(90 ${cx} ${cy})` : undefined}>
              {initials ? <>
                <text x={cx} y={cy - 2.2} className="plan-number plan-number--small">{cabin.id}</text>
                <text x={cx} y={cy + 3.6} className="plan-initials">{initials}</text>
              </> : <text x={cx} y={cy + (state === 'selected' || state === 'taken' || state === 'pmr' ? -2.6 : .2)} className="plan-number">{cabin.id}</text>}
              {state === 'selected' && <path d={`M ${cx - 3} ${cy + 3.4} l 2 2 l 4 -4.4`} className="plan-mark plan-mark--check" />}
              {state === 'taken' && <path d={`M ${cx - 2.4} ${cy + 1.4} l 4.8 4.8 M ${cx + 2.4} ${cy + 1.4} l -4.8 4.8`} className="plan-mark plan-mark--cross" />}
              {state === 'pmr' && <g className="plan-mark--pmr"><circle cx={cx} cy={cy + 3.8} r={2.6} /><path d={`M ${cx - .4} ${cy + 2.2} v 1.8 h 1.4 l .8 1.6`} /></g>}
            </g>
          </g>;
        })}
      </g>
    </svg>
  </div>;
}

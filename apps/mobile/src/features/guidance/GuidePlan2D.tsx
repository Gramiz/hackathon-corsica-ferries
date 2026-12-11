import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { cabins, deckLayout, shipPois, type Rect, type ShipDeckId } from '@corsica/shared';
import type { GuideOverlayData } from '../reservation/boat/GuideOverlay';

// Plan 2D du guidage : un pont passager (cabines, services), trajet animé,
// « Vous êtes ici » avec son halo d'incertitude et destination.
// Murs, locaux, cabines et cages d'escaliers viennent du même modèle que le calcul des trajets.
const px = (x: number) => (x + 16) / 32 * 1000; const py = (z: number) => z / 5.8 * 180 + 90;
const rectProps = (r: Rect) => ({ x: px(r.x0), y: py(r.z0), width: (r.x1 - r.x0) / 32 * 1000, height: (r.z1 - r.z0) / 5.8 * 180 });
const metresToPlan = 1 / 0.151;

export function GuidePlan2D({ deck, level, guide, targetCabin, vertical, zoom, frame = 0 }: {
  deck: ShipDeckId; level: number; guide: GuideOverlayData; targetCabin: string | null;
  vertical: boolean; zoom: number;
  /** Taille de la zone visible (fiche du bas sur téléphone) : on recentre quand elle change. */
  frame?: number;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const width = vertical ? 208 : 1066; const height = vertical ? 1066 : 208;
  const deckCabins = useMemo(() => cabins.filter(cabin => cabin.deck === level), [level]);
  const deckPois = useMemo(() => shipPois.filter(poi => poi.deck === deck && !['access', 'exit'].includes(poi.category)), [deck]);
  const layout = useMemo(() => deckLayout(deck), [deck]);
  const hull = useMemo(() => `M ${layout.outline.map(([x, z]) => `${px(x).toFixed(1)} ${py(z).toFixed(1)}`).join(' L ')} Z`, [layout]);
  const garage = level < 4;
  useEffect(() => {
    const node = scroller.current; if (!node || vertical) return;
    const wheel = (event: WheelEvent) => { if (event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY)) return; node.scrollLeft += event.deltaY; event.preventDefault(); };
    node.addEventListener('wheel', wheel, { passive: false });
    return () => node.removeEventListener('wheel', wheel);
  }, [vertical]);
  // Le plan suit « Vous êtes ici », sinon la destination, sinon le début du trajet.
  const focus = guide.here ?? guide.target ?? guide.route[0] ?? null;
  const focusKey = focus ? `${Math.round(focus.x / 40)}:${Math.round(focus.y / 40)}` : '';
  useLayoutEffect(() => {
    const node = scroller.current; if (!node) return;
    const marker = node.querySelector<SVGElement>('[data-focus]');
    if (!marker) { if (vertical) node.scrollTop = (node.scrollHeight - node.clientHeight) / 2; else node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2; return; }
    const box = marker.getBoundingClientRect(); const view = node.getBoundingClientRect();
    const margin = 60;
    const visible = box.left >= view.left + margin && box.right <= view.right - margin && box.top >= view.top + margin && box.bottom <= view.bottom - margin;
    if (!visible) marker.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  }, [deck, vertical, zoom, focusKey, Math.round(frame / 40)]);
  const upright = (x: number, y: number) => vertical ? `rotate(90 ${x} ${y})` : undefined;
  const routePath = guide.route.map((point, i) => `${i ? 'L' : 'M'} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(' ');
  return <div ref={scroller} className={`plan-scroll ${vertical ? 'plan-scroll--vertical' : ''}`} role="img"
    aria-label={`Plan du ${garage ? `garage ${deck}` : `pont ${deck}`}${guide.route.length > 1 ? ', avec le trajet' : ''}. Les étapes sont décrites dans le panneau.`}>
    <svg className="plan-svg" viewBox={vertical ? '-14 -12 208 1066' : '-12 -14 1066 208'} width={width * zoom} height={height * zoom}>
      <g transform={vertical ? 'translate(0 1042) rotate(-90)' : undefined}>
        <path d={hull} className={`plan-hull ${garage ? 'plan-hull--garage' : ''}`} />
        <text className="plan-bow" x={1000} y={92} transform={upright(1000, 90)}>AVANT</text>
        <text className="plan-bow" x={40} y={92} transform={upright(40, 90)}>ARRIÈRE</text>
        {layout.floor && layout.floor.map((r, i) => <rect key={`floor-${i}`} {...rectProps(r)} className="gd-floor" />)}
        {layout.rooms.map(room => <g key={room.id} className={`gd-room gd-room--${room.kind}`}>
          <rect {...rectProps(room)} /><title>{room.label ?? room.kind}</title>
          {room.doors.map((door, i) => {
            // Ouverture : un trait blanc sur la cloison.
            const along = door.side === 'port' || door.side === 'starboard';
            const at = door.side === 'port' ? room.z0 : door.side === 'starboard' ? room.z1 : door.side === 'aft' ? room.x0 : room.x1;
            return along ? <line key={i} className="gd-door" x1={px(door.at - door.width / 2)} x2={px(door.at + door.width / 2)} y1={py(at)} y2={py(at)} />
              : <line key={i} className="gd-door" x1={px(at)} x2={px(at)} y1={py(door.at - door.width / 2)} y2={py(door.at + door.width / 2)} />;
          })}
        </g>)}
        {layout.blocks.map((r, i) => <rect key={`block-${i}`} {...rectProps(r)} className="gd-block" />)}
        {layout.partitions.map((part, i) => <line key={`part-${i}`} x1={px(part.x0)} y1={py(part.z0)} x2={px(part.x1)} y2={py(part.z1)} className="gd-wall" />)}
        {level > 8 && layout.cabins.map((r, i) => <rect key={`svg-${i}`} {...rectProps(r)} rx={1} className="gd-cabin-plain" />)}
        {layout.cages.map(cage => <g key={cage.id} className={`gd-cage gd-cage--${cage.kind}`}>
          <rect {...rectProps(cage)} rx={1.2} /><title>{cage.label}</title>
          {cage.kind === 'lift'
            ? <path d={`M ${px((cage.x0 + cage.x1) / 2)} ${py((cage.z0 + cage.z1) / 2) - 3} l 2.4 2.4 h -4.8 Z M ${px((cage.x0 + cage.x1) / 2)} ${py((cage.z0 + cage.z1) / 2) + 3} l 2.4 -2.4 h -4.8 Z`} className="gd-cage-mark" />
            : <path d={`M ${px(cage.x0) + 2} ${py(cage.z1) - 2} h 3 v -3 h 3 v -3 h 3`} className="gd-cage-steps" />}
        </g>)}
        {deckCabins.map(cabin => <g key={cabin.id} className={`gd-cabin ${cabin.id === targetCabin ? 'gd-cabin--target' : ''}`}>
          <rect x={cabin.x + .3} y={cabin.y + .3} width={cabin.width - .6} height={cabin.height - .6} rx={1.6} />
          {cabin.id === targetCabin && <text x={cabin.x + cabin.width / 2} y={cabin.y + cabin.height / 2 + .2} className="plan-number" transform={upright(cabin.x + cabin.width / 2, cabin.y + cabin.height / 2)}>{cabin.id}</text>}
        </g>)}
        {deckPois.map(poi => <g key={poi.id} className="gd-poi" transform={`translate(${poi.x} ${poi.y})`}>
          <circle r={7} className="gd-poi-hit" /><circle r={3.4} />
          {/* Bulle du nom, affichée au survol : pilule arrondie, pointe vers le lieu. */}
          <g className="gd-poi-tag" transform={upright(0, 0)}>
            <path d={tagPath(poi.shortLabel.length * 2.55 + 7)} />
            <text y={-7.2} className="gd-poi-label">{poi.shortLabel}</text>
          </g>
        </g>)}
        {guide.route.length > 1 && <>
          <path d={routePath} className="gd-route-shadow" transform="translate(1.2 1.8)" />
          <path d={routePath} className="gd-route-edge" />
          <path d={routePath} className="gd-route" />
          <path d={routePath} className="gd-route-flow" />
        </>}
        {guide.qrs?.map(qr => {
          const next = qr.state === 'next'; const size = next ? 13 : 7;
          const scan = next && guide.onScanQr ? () => guide.onScanQr!(qr.id) : undefined;
          return <g key={qr.id} className={`gd-qr gd-qr--${qr.state}`} transform={`translate(${qr.x} ${qr.y})`} onClick={scan}
            role={scan ? 'button' : undefined} tabIndex={scan ? 0 : undefined} aria-label={scan ? 'Prochain QR code : simuler son scan' : undefined}
            onKeyDown={scan ? event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); scan(); } } : undefined}>
            <g transform={upright(0, 0)}>
              {next && <circle r={size * .95} className="gd-qr-glow" />}
              <rect x={-size / 2 - 1} y={-size / 2 - 1} width={size + 2} height={size + 2} rx={2} className="gd-qr-frame" />
              <rect x={-size / 2} y={-size / 2} width={size} height={size} rx={1.4} className="gd-qr-card" />
              <path d={qrPath(size * .78)} className="gd-qr-ink" />
              {next && <g className="gd-qr-tag"><rect x={-17} y={size / 2 + 2.5} width={34} height={7} rx={3.5} /><text y={size / 2 + 7.6}>Prochain QR</text></g>}
            </g>
          </g>;
        })}
        {guide.target && <g className="gd-target" transform={`translate(${guide.target.x} ${guide.target.y})`} {...(!guide.here ? { 'data-focus': true } : {})}>
          <g transform={upright(0, 0)}><path d="M 0 0 C -6 -8 -7 -11 -7 -14 A 7 7 0 1 1 7 -14 C 7 -11 6 -8 0 0 Z" /><circle cy={-14} r={2.6} className="gd-target-dot" /></g>
        </g>}
        {guide.here && <g className="gd-here" transform={`translate(${guide.here.x} ${guide.here.y})`} data-focus>
          <circle r={Math.max(6, guide.here.radius * metresToPlan)} className="gd-here-halo" />
          <circle r={5.4} className="gd-here-ring" /><circle r={3.6} className="gd-here-dot" />
        </g>}
      </g>
    </svg>
  </div>;
}
/** Pilule arrondie de largeur w au-dessus du point, avec une pointe vers lui. */
function tagPath(w: number) {
  const h = 7.4; const r = h / 2; const bottom = -5; const top = bottom - h;
  return `M ${-w / 2 + r} ${top} H ${w / 2 - r} A ${r} ${r} 0 0 1 ${w / 2 - r} ${bottom} H 1.8 L 0 ${bottom + 2} L -1.8 ${bottom} H ${-w / 2 + r} A ${r} ${r} 0 0 1 ${-w / 2 + r} ${top} Z`;
}

/** Motif stylisé de QR code (trois carrés de repérage et quelques modules), de côté s, centré. */
function qrPath(s: number) {
  const m = s / 9; const o = -s / 2;
  const finder = (x: number, y: number) => `M ${o + x * m} ${o + y * m} h ${3 * m} v ${3 * m} h ${-3 * m} Z M ${o + (x + 1) * m} ${o + (y + 1) * m} v ${m} h ${m} v ${-m} Z`;
  const dots = [[4, 0], [4, 2], [5, 1], [0, 4], [2, 4], [4, 4], [5, 5], [7, 4], [8, 5], [4, 6], [6, 7], [8, 8], [5, 8], [7, 6], [1, 5]]
    .map(([x, y]) => `M ${o + x! * m} ${o + y! * m} h ${m} v ${m} h ${-m} Z`).join(' ');
  return `${finder(0, 0)} ${finder(6, 0)} ${finder(0, 6)} ${dots}`;
}

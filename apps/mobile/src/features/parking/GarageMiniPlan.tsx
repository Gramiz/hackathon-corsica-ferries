import React from 'react';
import { findParkingSpot, parkingSpots } from '@corsica/shared';

// Petit plan (web) du garage : toutes les places, la vôtre en jaune, celles du groupe en violet.
const hull = 'M 16 1 L 850 1 Q 995 6 1042 90 Q 995 174 850 179 L 16 179 Q 4 179 4 167 L 4 13 Q 4 1 16 1 Z';
export function GarageMiniPlan({ spotId, groupSpots = [] }: { spotId: string; groupSpots?: string[] }) {
  const spot = findParkingSpot(spotId); if (!spot) return null;
  const onDeck = parkingSpots.filter(item => item.level === spot.level);
  return <svg className="mini-plan" viewBox="-6 -8 1056 196" role="img" aria-label={`Plan du garage ${spot.deck} : votre véhicule est file ${spot.lane}, place ${spot.number}, ${spot.x > 520 ? 'vers l’avant' : 'vers l’arrière'} du navire.`}>
    <path d={hull} className="mini-plan-hull" />
    {onDeck.map(item => <rect key={item.id} x={item.x} y={item.y} width={item.width} height={item.height} rx={1.5}
      className={item.id === spot.id ? 'mini-plan-spot mini-plan-spot--mine' : groupSpots.includes(item.id) ? 'mini-plan-spot mini-plan-spot--group' : 'mini-plan-spot'} />)}
    <circle cx={spot.x + spot.width / 2} cy={spot.y + spot.height / 2} r={16} className="mini-plan-ring" />
    <text x={1000} y={92} className="mini-plan-bow">AVANT</text>
    <text x={46} y={92} className="mini-plan-bow">ARRIÈRE</text>
  </svg>;
}

import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { anchorUrl, anchors, parkingSpots, shipDecks, spotUrl } from '@corsica/shared';
import './parking.css';

// Feuille à imprimer pour l'équipage : un QR code par repère (paliers) ou par place de parking.
// Chaque QR code contient une adresse web : l'appareil photo du téléphone suffit pour l'ouvrir.
type Label = { code: string; text: string; url: string };
export default function PrintSheetScreen() {
  const [kind, setKind] = useState<'anchors' | 'spots'>('anchors');
  const [garage, setGarage] = useState('3');
  const origin = typeof window === 'undefined' ? '' : window.location.origin;
  const labels = useMemo<Label[]>(() => kind === 'anchors'
    ? anchors.map(anchor => ({ code: anchor.id, text: anchor.label, url: anchorUrl(origin, anchor) }))
    : parkingSpots.filter(spot => spot.deck === garage).map(spot => ({ code: spot.id, text: `Garage ${spot.deck} · file ${spot.lane} · place ${spot.number}`, url: spotUrl(origin, spot) })), [kind, garage, origin]);
  const [svgs, setSvgs] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    void Promise.all(labels.map(async label => [label.code, await QRCode.toString(label.url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M' })] as const))
      .then(entries => { if (alive) setSvgs(Object.fromEntries(entries)); });
    return () => { alive = false; };
  }, [labels]);
  return <div className="cf-page-scroll"><main className="print-page">
    <div className="print-head">
      <div>
        <h1>QR codes du navire · {kind === 'anchors' ? 'repères' : `places du garage ${garage}`}</h1>
        <p>À coller à chaque palier d’escalier et d’ascenseur, et sur le pilier ou au sol de chaque place. Le code imprimé sous le QR code se saisit dans l’application si la caméra n’est pas disponible. Les adresses pointent vers {origin}.</p>
      </div>
      <div className="print-tools">
        <select aria-label="Type de QR codes" value={kind} onChange={event => setKind(event.target.value as 'anchors' | 'spots')}>
          <option value="anchors">Repères ({anchors.length})</option>
          <option value="spots">Places de parking</option>
        </select>
        {kind === 'spots' && <select aria-label="Garage" value={garage} onChange={event => setGarage(event.target.value)}>
          {shipDecks.filter(deck => deck.level < 4).map(deck => <option key={deck.id} value={deck.id}>Garage {deck.id} ({parkingSpots.filter(spot => spot.deck === deck.id).length} places)</option>)}
        </select>}
        <button className="cf-btn" onClick={() => window.print()}>Imprimer</button>
      </div>
    </div>
    <div className="print-grid">{labels.map(label => <div key={label.code} className="print-label">
      {svgs[label.code] ? <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: svgs[label.code]! }} /> : <div style={{ width: 150, height: 150 }} />}
      <span className="print-code">{label.code}</span>
      <span className="print-text">{label.text}</span>
    </div>)}</div>
  </main></div>;
}

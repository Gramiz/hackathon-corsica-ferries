import React, { useEffect, useRef, useState } from 'react';
import { anchors, parkingSpots, parseScan, type ScanResult } from '@corsica/shared';
import { Icon } from './Icon';

// Lecteur de QR code (web) : caméra arrière via la bibliothèque qr-scanner, ou saisie du code
// imprimé sous le QR (accessible si la caméra est refusée, indisponible ou pour une personne
// malvoyante). La caméra du navigateur exige HTTPS (ou localhost).
export function QrScannerDialog({ title, hint, onResult, onClose }: {
  title: string; hint: string; onResult: (result: ScanResult) => void; onClose: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [camera, setCamera] = useState<'starting' | 'on' | 'off'>('starting');
  const [cameraIssue, setCameraIssue] = useState('');
  const [code, setCode] = useState('');
  const [issue, setIssue] = useState('');
  const done = useRef(false);
  const deliver = (text: string) => {
    const result = parseScan(text);
    if (result.kind === 'unknown') { setIssue('Ce QR code n’est pas un repère du navire ni une place de parking.'); return false; }
    if (done.current) return true;
    done.current = true; onResult(result); return true;
  };
  useEffect(() => {
    let stopped = false; let scanner: { stop: () => void; destroy: () => void } | null = null;
    if (!window.isSecureContext) {
      setCamera('off');
      setCameraIssue('La caméra n’est disponible qu’en HTTPS. Utilisez l’appareil photo du téléphone ou saisissez le code imprimé sous le QR code.');
      return;
    }
    import('qr-scanner').then(async ({ default: QrScanner }) => {
      if (stopped || !video.current) return;
      const instance = new QrScanner(video.current, result => { deliver(result.data); }, { preferredCamera: 'environment', highlightScanRegion: true, highlightCodeOutline: true, maxScansPerSecond: 8 });
      scanner = instance;
      await instance.start();
      if (!stopped) setCamera('on');
    }).catch((failure: unknown) => {
      if (stopped) return;
      setCamera('off');
      const denied = failure instanceof Error ? /denied|not ?allowed|permission/i.test(failure.message) : /denied|permission/i.test(String(failure));
      setCameraIssue(denied ? 'Accès à la caméra refusé. Saisissez le code imprimé sous le QR code.' : 'Aucune caméra disponible. Saisissez le code imprimé sous le QR code.');
    });
    return () => { stopped = true; scanner?.stop(); scanner?.destroy(); };
  }, []);
  useEffect(() => {
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [onClose]);
  useEffect(() => { if (camera === 'off') input.current?.focus(); }, [camera]);
  return <div className="qr-backdrop" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="qr-dialog" role="dialog" aria-modal="true" aria-labelledby="qr-title">
      <div className="qr-head">
        <h2 id="qr-title">{title}</h2>
        <button className="cs-tool cs-tool--flat" aria-label="Fermer" onClick={onClose}><Icon name="close" size={20} color="currentColor" /></button>
      </div>
      <p className="qr-hint">{hint}</p>
      <div className={`qr-camera qr-camera--${camera}`}>
        <video ref={video} muted playsInline aria-label="Image de la caméra" />
        {camera === 'starting' && <div className="qr-camera-note" role="status"><div className="cs-spinner" aria-hidden="true" />Ouverture de la caméra…</div>}
        {camera === 'off' && <div className="qr-camera-note" role="status"><Icon name="qr" size={34} color="currentColor" /><span>{cameraIssue}</span></div>}
      </div>
      <form className="qr-manual" onSubmit={event => { event.preventDefault(); setIssue(''); deliver(code); }}>
        <label htmlFor="qr-code">Code imprimé sous le QR code</label>
        <div className="qr-manual-row">
          <input ref={input} id="qr-code" value={code} onChange={event => { setCode(event.target.value.toUpperCase()); setIssue(''); }} placeholder="R-5-AV ou 3-B-12" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
          <button className="cf-btn" type="submit" disabled={!code.trim()}>Valider</button>
        </div>
        {!!issue && <p className="qr-issue" role="alert">{issue}</p>}
      </form>
      <details className="qr-demo">
        <summary>Démonstration · simuler un scan</summary>
        <div className="qr-demo-body">
          <select aria-label="Repère à simuler" defaultValue="" onChange={event => { if (event.target.value) deliver(event.target.value); }}>
            <option value="" disabled>Repère du navire…</option>
            {anchors.map(anchor => <option key={anchor.id} value={anchor.id}>{anchor.id} — {anchor.label}</option>)}
          </select>
          <select aria-label="Place de parking à simuler" defaultValue="" onChange={event => { if (event.target.value) deliver(event.target.value); }}>
            <option value="" disabled>Place de parking…</option>
            {parkingSpots.filter(spot => spot.number % 6 === 1).map(spot => <option key={spot.id} value={spot.id}>Garage {spot.deck} · file {spot.lane} · place {spot.number}</option>)}
          </select>
        </div>
      </details>
    </div>
  </div>;
}

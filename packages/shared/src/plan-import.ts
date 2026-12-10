// Format intermédiaire interne, distinct du format CSV encore inconnu du fournisseur.
// Aucun équipement ni tarif n'est déduit des coordonnées.
export interface VesselPlan {
  version: 1;
  vesselId: string;
  name: string;
  source: string;
  illustrative: boolean;
  decks: { id: string; label: string }[];
  cabins: { id: string; deck: string; x: number; y: number; width: number; height: number; doorNode: string; capacity: number | null; accessible: boolean | null; window: boolean | null; phoneKey: boolean | null }[];
  nodes: { id: string; deck: string; x: number; y: number; label: string }[];
  edges: { id: string; from: string; to: string; cost: number; stairs: boolean }[];
  places: { id: string; deck: string; label: string; category: string; nodeId: string }[];
}
export function readCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false, closed = false;
  const source = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const firstLine = source.slice(0, source.indexOf('\n') < 0 ? undefined : source.indexOf('\n'));
  const separator = firstLine.includes(';') ? ';' : ',';
  for (let i = 0; i <= source.length; i++) {
    const char = source[i] ?? '\n';
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') { cell += '"'; i++; }
      else if (char === '"') { quoted = false; closed = true; }
      else if (i === source.length) throw new Error('CSV : guillemet non fermé.');
      else cell += char;
    } else if (char === separator || char === '\n') {
      row.push(cell.trim()); cell = ''; closed = false;
      if (char === '\n') { if (row.some(Boolean)) rows.push(row); row = []; }
    } else if (char === '"') {
      if (cell || closed) throw new Error('CSV : guillemet inattendu.');
      quoted = true;
    } else {
      if (closed && char.trim()) throw new Error('CSV : caractères après un guillemet fermé.');
      if (!closed) cell += char;
    }
  }
  const headers = rows.shift();
  if (!headers?.length || headers.some(header => !header) || new Set(headers).size !== headers.length) throw new Error('CSV : en-têtes absents ou dupliqués.');
  return rows.map((values, index) => {
    if (values.length !== headers.length) throw new Error(`CSV : nombre de colonnes invalide à la ligne ${index + 2}.`);
    return Object.fromEntries(headers.map((header, i) => [header, values[i]!]));
  });
}
export function importVesselPlan(metadata: { vesselId: string; name: string; source: string; illustrative: boolean }, files: { decks: string; cabins: string; nodes: string; edges: string; places: string }): VesselPlan {
  if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(metadata.vesselId) || !metadata.name?.trim() || !metadata.source?.trim() || typeof metadata.illustrative !== 'boolean') throw new Error('Métadonnées du navire invalides.');
  function value(row: Record<string,string>, key: string) { if (!row[key]) throw new Error(`Champ ${key} obligatoire.`); return row[key]!; }
  function number(row: Record<string,string>, key: string, positive = false) { const result = Number(value(row,key)); if (!Number.isFinite(result) || (positive && result <= 0)) throw new Error(`Nombre ${key} invalide.`); return result; }
  function optionalBoolean(row: Record<string,string>, key: string) { const input = row[key]; if (!input || input === 'unknown') return null; if (!['true','false'].includes(input)) throw new Error(`Booléen ${key} invalide.`); return input === 'true'; }
  function unique<T extends { id: string }>(items: T[], kind: string): T[] { if (new Set(items.map(item => item.id)).size !== items.length) throw new Error(`Identifiant ${kind} dupliqué.`); return items; }
  const decks = unique(readCsv(files.decks).map(row => ({ id: value(row,'id'), label: value(row,'label') })), 'pont');
  if (!decks.length) throw new Error('Le navire doit contenir au moins un pont.');
  const nodes = unique(readCsv(files.nodes).map(row => ({ id: value(row,'id'), deck: value(row,'deck'), x: number(row,'x'), y: number(row,'y'), label: value(row,'label') })), 'nœud');
  const cabins = unique(readCsv(files.cabins).map(row => {
    const capacity = row.capacity && row.capacity !== 'unknown' ? number(row,'capacity',true) : null;
    if (capacity !== null && !Number.isInteger(capacity)) throw new Error('Capacité entière attendue.');
    return { id: value(row,'id'), deck: value(row,'deck'), x: number(row,'x'), y: number(row,'y'), width: number(row,'width',true), height: number(row,'height',true), doorNode: value(row,'doorNode'), capacity, accessible: optionalBoolean(row,'accessible'), window: optionalBoolean(row,'window'), phoneKey: optionalBoolean(row,'phoneKey') };
  }), 'cabine');
  const edges = unique(readCsv(files.edges).map(row => {
    const stairs = optionalBoolean(row,'stairs');
    if (stairs === null) throw new Error('Chaque liaison doit préciser stairs=true ou stairs=false.');
    return { id: value(row,'id'), from: value(row,'from'), to: value(row,'to'), cost: number(row,'cost',true), stairs };
  }), 'liaison');
  const places = unique(readCsv(files.places).map(row => ({ id: value(row,'id'), deck: value(row,'deck'), label: value(row,'label'), category: value(row,'category'), nodeId: value(row,'nodeId') })), 'lieu');
  const nodeById = new Map(nodes.map(node => [node.id,node]));
  for (const item of [...nodes,...cabins,...places]) if (!decks.some(deck => deck.id === item.deck)) throw new Error(`Pont inconnu pour ${item.id}.`);
  for (const item of [...cabins.map(cabin => ({ ...cabin, nodeId: cabin.doorNode })),...places]) {
    if (nodeById.get(item.nodeId)?.deck !== item.deck) throw new Error(`Accès absent ou situé sur un autre pont pour ${item.id}.`);
  }
  for (const edge of edges) if (edge.from === edge.to || !nodeById.has(edge.from) || !nodeById.has(edge.to)) throw new Error(`Liaison ${edge.id} invalide.`);
  return { version: 1, vesselId: metadata.vesselId, name: metadata.name, source: metadata.source, illustrative: metadata.illustrative, decks, cabins, nodes, edges, places };
}

// Précalcule les paliers et les temps de marche entre eux : la géométrie du navire est fixe,
// et ce calcul prend plusieurs secondes sur un téléphone.
// Usage : npm run build:walk-graph (après toute modification des ponts, cages ou locaux).
import { writeFileSync } from 'node:fs';
import { computeWalkGraph } from '../packages/shared/src/ship-walk';

const graph = computeWalkGraph();
writeFileSync(new URL('../packages/shared/src/walk-graph.generated.ts', import.meta.url),
  `// Généré par scripts/build_walk_graph.ts — ne pas modifier à la main.\nexport const walkGraph: { landings: [string, number][]; walks: Record<string, [string, number][]> } = ${JSON.stringify(graph)};\n`);
console.log(`${graph.landings.length} paliers précalculés.`);

import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { importVesselPlan } from '../packages/shared/src/plan-import';
async function main() {
const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage : npm run plans:import -- dossier-normalise sortie.json');
const root = resolve(input);
const metadata = JSON.parse(await readFile(resolve(root,'vessel.json'),'utf8'));
const files = Object.fromEntries(await Promise.all(['decks','cabins','nodes','edges','places'].map(async name => [name,await readFile(resolve(root,`${name}.csv`),'utf8')])));
const plan = importVesselPlan(metadata, files as Parameters<typeof importVesselPlan>[1]);
await mkdir(dirname(resolve(output)),{ recursive: true });
await writeFile(resolve(output),JSON.stringify(plan,null,2)+'\n');
console.log(`Plan validé : ${plan.name} · ${plan.decks.length} pont(s) · ${plan.cabins.length} cabine(s) · ${plan.places.length} lieu(x).\n${resolve(output)}`);
}
main().catch(error => { console.error((error as Error).message); process.exitCode = 1; });

import { boat, cabins, nodes, edges } from './boat';
import { shipDecks } from './ship-layout';
import { shipPois } from './places';
import type { VesselPlan } from './plan-import';
export const demoVesselPlan: VesselPlan = {
  version: 1, vesselId: boat.id, name: boat.name, source: 'Numéros issus du plan public de 2022 ; géométrie, équipements et circulation simulés.', illustrative: true,
  decks: shipDecks.map(deck => ({ id: deck.id, label: deck.label })),
  cabins: cabins.map(({ priceCents, ...cabin }) => ({ ...cabin, deck: String(cabin.deck), phoneKey: null })),
  nodes: nodes.map(node => ({ ...node, deck: String(node.deck) })),
  edges: edges.map(edge => ({ id: edge.id, from: edge.from, to: edge.to, cost: edge.cost, stairs: edge.stairs === true })),
  places: shipPois.filter(poi => nodes.some(node => node.id === `poi-${poi.id}`)).map(poi => ({ id: poi.id, deck: poi.deck, label: poi.label, category: poi.category, nodeId: `poi-${poi.id}` })),
};

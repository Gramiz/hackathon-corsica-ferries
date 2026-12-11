// Services à bord proposés en complément du billet (démonstration : aucun paiement).
export type ServiceCategory = 'food' | 'wifi';
export interface OnboardService {
  id: string; category: ServiceCategory; name: string; priceCents: number;
  /** Prix pratiqué à bord, quand la réservation à l'avance est moins chère. */
  onboardCents?: number;
  description: string;
  /** Lieu du bord (repère du plan) où présenter son code. */
  placeId: string;
}
export const serviceCategories: { id: ServiceCategory; title: string; icon: 'food' | 'wifi'; intro: string }[] = [
  { id: 'food', title: 'Restauration', icon: 'food', intro: 'Réservez vos repas à l’avance : présentez simplement votre carte d’embarquement au comptoir.' },
  { id: 'wifi', title: 'Wifi', icon: 'wifi', intro: 'Restez connecté pendant la traversée : le code d’accès est remis à bord, à la réception.' },
];
export const onboardServices: OnboardService[] = [
  { id: 'breakfast', placeId: 'sweet-cafe', category: 'food', name: 'Formule petit déjeuner continental', priceCents: 850, description: 'Boisson chaude, jus de fruit, viennoiserie, pain, beurre et confiture, servis au bar du bord le matin.' },
  { id: 'navy-bag', placeId: 'yellows', category: 'food', name: 'Formule Navy Bag', priceCents: 1290, description: 'Panier repas à emporter, prévu pour les passagers en fauteuil ou sur le pont.' },
  { id: 'self-gourmand', placeId: 'yellows', category: 'food', name: 'Formule Yellow’s Self Gourmand', priceCents: 2050, onboardCents: 2670, description: 'Entrée, plat, dessert et boisson au self-service du bord.' },
  { id: 'food-pass', placeId: 'yellows', category: 'food', name: 'Food Pass (valeur 30€)', priceCents: 2500, description: 'Crédit de 30 € à utiliser dans les bars et restaurants du bord pendant la traversée.' },
  { id: 'wifi-digital-plus', placeId: 'information', category: 'wifi', name: 'Wifi pack Digital Plus', priceCents: 1499, description: 'Navigation web et messageries pendant toute la traversée, pour un appareil.' },
  { id: 'wifi-star-plus', placeId: 'information', category: 'wifi', name: 'Wifi pack Star Plus', priceCents: 3000, description: 'Connexion plus rapide, adaptée aux appels vidéo et au streaming, pour un appareil pendant toute la traversée.' },
];
/** Raison pour laquelle un service n'est pas proposé à ce billet, sinon null. */
export function serviceUnavailable(service: OnboardService, reservation: { cabinCount: number }) {
  // Le Navy Bag est un panier repas pour les passagers sans cabine.
  if (service.id === 'navy-bag' && reservation.cabinCount > 0) return 'Ce service n’est pas compatible avec vos prestations.';
  return null;
}
export const servicesKey = (ref: string) => `corsica:services:${ref}`;
export const euros = (cents: number) => (cents / 100).toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' });

export type ServiceQuantities = Record<string, number>;
export function serviceSelectionIssue(value: unknown, reservation: { cabinCount: number; passengers: unknown[] }): string | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return 'Choix de services invalide.';
  for (const [id, quantity] of Object.entries(value)) {
    const service = onboardServices.find(item => item.id === id);
    if (!service) return 'Service inconnu.';
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 0 || quantity > Math.max(1, reservation.passengers.length)) return 'La quantité doit être comprise entre zéro et le nombre de voyageurs.';
    if (quantity > 0) { const issue = serviceUnavailable(service, reservation); if (issue) return issue; }
  }
  return null;
}
export const cleanServiceQuantities = (value: ServiceQuantities): ServiceQuantities => Object.fromEntries(onboardServices.filter(service => Number.isInteger(value[service.id]) && value[service.id]! > 0).map(service => [service.id, value[service.id]!]));

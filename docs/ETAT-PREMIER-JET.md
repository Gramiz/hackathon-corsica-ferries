# État du premier jet

Historique du socle initial. La version suivante est décrite dans [l’état de la réservation et du bateau 3D](ETAT-RESERVATION-3D.md).

7 décembre 2026. L’utilisateur a demandé d’arrêter les tests et de se limiter à un premier jet. Aucun test ni nouvelle vérification visuelle n’est lancé après cette demande.

## Code en place

- Monorepo npm : `apps/mobile`, `apps/api`, `packages/shared`.
- Application Expo/React Native avec onglets système, palette Corsica Ferries et variante sombre.
- Ponts 5 et 6 représentés par un schéma simplifié ; sélection de une à quatre cabines et prix affichés.
- Réservation atomique côté API et billet de démonstration.
- Code de groupe partagé entre appareils.
- Guidage depuis un départ simulé, option sans escalier et recalcul selon les pannes d’ascenseur.
- Interface équipage : incidents, demandes d’ouverture, passage « en route » puis « ouverte ».
- Backend Fastify/PostgreSQL avec sessions publiques de démonstration et événements WebSocket.
- Stockage local du dernier état pour consultation ; reconnexion et rechargement de l’état côté client.
- Instructions de lancement et fichiers `.env.example`.
- Identifiant iOS demandé : `com.hackathon.corsicaferie`, renseigné dans la configuration Expo et le projet Xcode local généré. Nom affiché choisi par l’utilisateur : « Corsica Ferries », appliqué dans Expo et les projets natifs iOS/Android générés.

## Limites conservées volontairement

- Plan non calibré, données et prix fictifs, aucune connexion à Corsica Ferries.
- Pas encore d’optimisation automatique de proximité du groupe, de scan QR, de Bluetooth, de paiement ni de notifications push.
- La localisation de départ est simulée et indiquée comme telle.
- Les comptes passager et équipage sont publics lorsque `DEMO_MODE=true` : ne pas utiliser de données personnelles réelles.
- L’API n’est pas déployée et aucun build n’a été envoyé sur TestFlight.
- La composition des écrans et le placement de l’action principale doivent encore être affinés.

## Vérifications déjà effectuées avant l’arrêt demandé

- Quatre tests de navigation et six tests d’intégration API ont passé.
- TypeScript a passé avant les derniers ajustements visuels.
- Bundle JavaScript Android exporté.
- Compilation native iOS réussie après contournement ciblé d’un bug du lanceur Expo.
- Compilation native Android réussie ; installation initiale bloquée par l’espace disponible dans l’émulateur existant. Un émulateur isolé a ensuite été préparé, puis arrêté sans poursuivre les tests après la demande de l’utilisateur. Les données de l’émulateur existant n’ont pas été effacées.
- Le parcours iOS a été parcouru jusqu’à une réservation de démonstration et l’ouverture du guidage.
- Les derniers ajustements de marge sous l’en-tête et du libellé de retour natif n’ont pas été revérifiés.

Ces éléments ne constituent pas une validation finale du premier jet.

## Reprise ultérieure

Commencer par le README. Les points de reprise sont l’amélioration du plan réel et de l’UX de sélection, puis la réservation de groupe plus intelligente. Reprendre les vérifications et les builds de distribution uniquement lorsque l’utilisateur le demandera.

L’audit npm effectué avant l’arrêt signalait des avis modérés transitifs autour de `minimatch` dans les outils Expo ; aucun changement majeur forcé de SDK n’a été appliqué pour les contourner.

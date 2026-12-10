# Revue du design — Traversée de nuit

Date : 10 décembre 2026. Périmètre : application web, écran de sélection et continuité de réservation. Direction validée par l’utilisateur : troisième maquette, avec un navire 3D interactif stylisé et des plans provisoires.

## Référence et preuves

- Référence : `docs/design/traversee-de-nuit-reference.png`, 1487 × 1058 pixels.
- Réalisation navigateur : `.impeccable/review/desktop.png`, 1488 × 1058 pixels CSS ; `.impeccable/review/mobile.png`, 390 × 844 ; `.impeccable/review/user-576.png`, 576 × 725.
- État comparé : famille de six voyageurs, cabines 4131 et 4129, pont 4, total cabines 123 €.
- Comparaison complète : `.impeccable/review/comparison.png`, référence à gauche et réalisation à droite. La référence a été normalisée d’un pixel en largeur ; aucune différence de densité ne sert de constat.
- Régions examinées ensemble : `compare-summary.png`, `compare-ship.png`, `compare-decks.png` dans le même dossier.
- Captures fournies par le navigateur intégré, exportées initialement en JPEG puis converties en PNG sans changement de dimensions. Les fichiers de revue restent ignorés par Git.

## Historique des corrections

La première revue a demandé des corrections. Ses captures sont conservées dans `.impeccable/review/before-review-fixes/`.

| Constat | Correction | Résultat observé après correction |
| --- | --- | --- |
| Bateau trop petit à 576 × 725 | Cadrage et orientation adaptés aux écrans compacts plus larges | Navire entier occupant presque la largeur disponible |
| Proposition peu visible sur le navire | Repère jaune portant les identifiants réellement sélectionnés | `4131 + 4129` lisible sur les trois formats |
| Typographie du bouton principal neutralisée par un raccourci CSS | Héritage limité à la famille de police | Taille et graisse du bouton rétablies |
| Plusieurs commandes principales trop petites | Cibles principales élargies à 48 px | Commandes, sélection de pont et cabines plus faciles à toucher |
| Fond marin non chargé à l’adresse réservée `/assets` | Déplacement vers `public/images/sea-night.png` | Texture visible et présente dans l’export web |
| Bateau rogné lors du changement de largeur | Réinitialisation du cadrage au changement de disposition, mesure de la fiche | Aucun débordement horizontal constaté aux trois tailles |

Le passage de verdict du relecteur indépendant conclut **SHIP** pour le prototype de hackathon. Aucun défaut visuel P0/P1/P2 restant n’a été identifié dans le périmètre examiné.

## Surfaces de fidélité

- **Typographie :** hiérarchie titre, voyageurs, identifiants, capacité et prix conservée ; famille système conforme au contrat validé. Bouton principal jaune à texte bleu et graisse affirmée. Quelques libellés secondaires peuvent encore être affinés.
- **Espacement et composition :** résumé à gauche, bateau au centre et ponts à droite sur ordinateur ; fiche inférieure et commandes compactes sur téléphone. Les captures n’affichent pas de chevauchement bloquant ni de débordement horizontal.
- **Couleurs :** bleu Corsica et jaune de marque conservés, palette nocturne cohérente, états sélectionnés lisibles et texte de démonstration visible.
- **Images et 3D :** mer décorative générée pour le projet, avec provenance dans `apps/mobile/public/images/SOURCES.md`. Le bateau reste une vraie scène WebGL. Sa géométrie stylisée, l’inventaire complet de démonstration et les dix niveaux sont des adaptations explicitement acceptées ; la maquette photographique ne prouve aucun plan réel.
- **Texte et données :** identifiants, capacité et prix proviennent des données du prototype. Les positions, équipements et tarifs restent présentés comme provisoires. Le départ de démonstration est dynamique ; le récapitulatif vérifié le 10 décembre porte sur le dimanche 13 décembre 2026.

## Vérification fonctionnelle

Dans le navigateur intégré :

- Recherche pour six voyageurs avec budget cabines de 180 €, choix de deux cabines à 123 €.
- Validation API de la sélection, retour à la réservation puis récapitulatif à 326 € ; aucune confirmation de réservation effectuée pendant ce contrôle.
- Ajout et retrait d’une cabine depuis la liste, consultation de fiche et des services à bord.
- Vues Plan/3D/liste, déplacement et zoom clavier, recentrage et adaptation de largeur.
- Console sans erreur lors du contrôle final ; API accessible en local. L’ancienne IP Wi-Fi ne répondant plus, le fichier `.env` local ignoré a été réglé sur `http://localhost:3001` pour cet aperçu. Un téléphone physique nécessite l’IP actuelle du poste.

TypeScript, export web et six tests de caméra passent. Ces vérifications ne constituent pas une mesure de fluidité sur téléphone réel.

## Suivi et limites

- Vérifier Safari sur iPhone 14, navigateur Android, gestes tactiles réels et lecteurs d’écran.
- Quelques liens secondaires conservent une cible compacte ; agrandir leur zone interactive lors d’une prochaine passe d’accessibilité.
- Intégrer les plans fournis par l’organisateur, puis vérifier cabines, portes, passages et accessibilité ; aucun itinéraire d’évacuation validé n’est fourni.
- Le niveau de détail photographique de la maquette reste hors du périmètre convenu.

## Liste de livraison

- [x] Refonte nocturne et scène interactive livrées.
- [x] Repère de sélection et cadrage compact corrigés puis recapturés.
- [x] Comparaisons complètes et détaillées examinées.
- [x] Parcours principal vérifié et export web disponible.
- [x] Provenance de l’image décorative conservée.
- [ ] Plans officiels et essais sur appareils réels : à venir.

final result: passed

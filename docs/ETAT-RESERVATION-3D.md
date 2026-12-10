# Réservation et bateau 3D — état de l’implémentation

7 décembre 2026. Le parcours défini avec l’utilisateur a été implémenté dans l’application React Native existante. Les essais sur simulateur et appareil n’ont pas été repris, conformément à sa consigne de rester sur un premier jet.

## Correction du 8 décembre — chargement de Three.js sur téléphone

Le chargement des cabines échouait dans l’entrée CommonJS de Three.js r187 : elle appelle `process.emitWarning`, une API Node.js absente de React Native. Le resolver dans `apps/mobile/metro.config.js` dirige désormais les imports et les `require('three')` vers une seule entrée ES module sur iOS et Android, y compris ceux de React Three Fiber et des addons.

Après cette modification de Metro, redémarrer le serveur de développement puis recharger complètement l’app. Cette correction JavaScript ne nécessite pas à elle seule une nouvelle compilation native.

Vérifications ciblées : TypeScript réussi ; exports de développement iOS et Android réussis ; les deux source maps contiennent une seule entrée `three.module.js` et aucune entrée `three.cjs`, tout en incluant la distribution native de développement de React Three Fiber. Cette vérification du graphe de modules ne constitue pas un essai du rendu GPU sur téléphone.

## Optimisation du 8 décembre — rotation et zoom sur iPhone 14

Le retour utilisateur situe les saccades pendant les gestes de rotation et de zoom. Auparavant, chaque événement tactile mettait à jour l’état React de tout l’écran. La caméra et la rotation utilisent maintenant des références mutables, appliquées dans la boucle de rendu. L’état React ne reçoit la vue finale qu’au relâchement du geste. Le rendu reste à la demande : aucun mouvement de caméra continu quand la scène est au repos.

Les numéros et prix utilisent dix chiffres plats triangulés une seule fois, puis assemblés en un seul maillage par pont actif. Ils restent masqués pendant le geste et reviennent au relâchement si le zoom atteint le seuil prévu. Toutes les cabines sont conservées. Les transformations des cabines instanciées ne sont plus recalculées lors d’un simple changement de sélection ou de couleur. L’éclairage utilise des matériaux Lambert plus simples et l’anticrénelage MSAA natif est désactivé ; les contours peuvent donc être moins lissés.

Comptage des triangles des annotations, avec les mêmes numéros et prix de démonstration :

| Pont | Cabines | Avant | Après | Réduction |
| --- | ---: | ---: | ---: | ---: |
| 4 | 271 | 123 576 | 30 445 | 75 % |
| 5 | 316 | 155 156 | 37 981 | 76 % |
| 6 | 151 | 76 848 | 19 022 | 75 % |

Ce comptage de géométrie sur le poste de développement ne mesure pas les images par seconde sur téléphone. Aucun essai visuel ni mesure de fluidité sur appareil n’a été réalisé par l’agent. Les changements sont JavaScript : recharger complètement l’app déjà équipée d’Expo GL, sans nouvelle compilation native nécessaire pour cette optimisation.

Vérifications ciblées après optimisation : TypeScript réussi ; exports de développement iOS et Android réussis, avec la nouvelle géométrie plate incluse et une seule entrée Three.js ES module, sans `three.cjs`.

## Refonte du 8 décembre — manipulation et repères à bord

- Un doigt déplace la carte. Le pincement zoome sur le point situé entre les deux doigts ; la rotation à deux doigts tourne autour de ce même point. Les déplacements suivent le repère de la caméra après rotation. Une petite zone neutre limite les rotations accidentelles pendant un pincement.
- L’ajout ou le retrait d’un doigt recale les références du geste pour éviter un saut. Une courte protection évite de sélectionner une cabine à la fin d’un déplacement. Le bord gauche conserve la priorité au retour système.
- Bouton Plan / 3D, recentrage, zoom borné et position de caméra limitée autour du bateau. Le changement de pont conserve le déplacement, le zoom et l’orientation ; la hauteur cible suit le pont actif.
- Les commandes de caméra ont une transition amortie, interrompue dès qu’un geste commence. Le réglage système Réduire les animations est pris en compte. Le rendu s’arrête quand la vue est stabilisée.
- Coque galbée jaune et bleue, bordures et rubans de fenêtres, rambardes, espaces de restauration avec tables, salons, auditorium et mobilier extérieur. Les décorations statiques sont regroupées par matériau : le comptage de construction donne 11 à 20 lots et environ 4 500 à 11 200 triangles sur les ponts examinés, hors cabines et annotations. Cela ne mesure pas les performances sur appareil.
- Menu « À bord » accessible aussi depuis la liste : restaurants, salons, services, accès et sorties. Chaque lieu permet de sélectionner son pont et de centrer la caméra. Pictogrammes orientés vers la caméra, fiche textuelle et retour aux cabines.
- Les noms et les ponts des lieux sont relevés sur le plan public de 2022 ; les coordonnées, le mobilier et les volumes restent schématiques. Les sorties sont des repères du document, sans calcul de parcours d’évacuation ni validation opérationnelle.

Le code est réparti dans `apps/mobile/src/features/reservation/boat/` : calcul de vue, géométrie statique, cabines instanciées, caméra/gestes, lieux et pictogrammes. Le resolver Metro de Three.js est conservé.

La construction géométrique du modèle a été examinée par un aperçu vectoriel statique ; cet aperçu n’est pas une capture de l’app native et ne valide ni ses gestes ni son rendu GL. La capture native n’a pas pu être réalisée depuis cet environnement (service CoreSimulator inaccessible). Aucun scénario d’essai sur simulateur ou téléphone n’a été exécuté.

Vérifications finales de cette refonte : `npm run typecheck` réussi sur les trois workspaces ; exports de développement iOS et Android réussis. Les deux source maps incluent la nouvelle caméra, le modèle, les lieux, les pictogrammes à traits remplis et la restauration du cadrage des cabines. Une seule entrée `three.module.js` est présente, sans `three.cjs`. Recharger complètement l’app pour repartir avec la nouvelle position de caméra ; aucune dépendance native n’a été ajoutée.

## Correction du 8 décembre — graphe Metro après réorganisation

Le serveur de développement resté ouvert a échoué au chargement différé de `BoatScene.tsx` avec `Got unexpected undefined` dans `Graph._recursivelyCommitModule`. Les exports complets précédents ne reproduisaient pas cet état du graphe incrémental. La réorganisation des fichiers pendant la surveillance est la cause probable.

Metro a été arrêté puis redémarré avec `--clear`. Le script racine `npm run dev:mobile:clear` transmet explicitement cette option à Expo, sans la perdre entre les scripts npm imbriqués. Le chargement HTTP réel a ensuite été vérifié sur le serveur actif : bundle initial et deux demandes successives du module différé de la scène, pour iOS puis Android, tous en HTTP 200 avec la nouvelle géométrie et les calculs de caméra présents. Cette vérification du serveur n’est pas un essai du rendu GPU sur téléphone. L’app doit faire un Reload complet pour abandonner la promesse d’import qui avait échoué ; aucune compilation native n’est nécessaire.

## Disponible dans le code

- Recherche en aller simple : ports, date, adultes/enfants/bébés, animaux, véhicule et gabarit, préférence de cabine et besoin d’une cabine adaptée.
- Catalogue de traversées explicitement fictives sur le Mega Serena : choix de date, tri par prix ou horaire et prix pour les voyageurs et le véhicule.
- Quatre onglets natifs : Réserver, Mes voyages, Mon groupe, Compte. SF Symbols sur iOS, Ionicons sur Android.
- Vue 3D native plein écran, hors des onglets : Three.js, React Three Fiber native et Expo GL ; retour, déplacement à un doigt, rotation et pincement à deux doigts, bascule Plan / 3D, zoom, recentrage et vue éclatée.
- Navigation entre les ponts 2, 3, 3C et 4 à 10. Les ponts 4/5/6 contiennent les cabines. Les autres niveaux représentent les garages et espaces communs.
- Relevé manuel de 738 numéros de cabines du plan public : 271 au pont 4, 316 au pont 5, 151 au pont 6. Les coordonnées sont normalisées et la géométrie schématique ; la transcription et son exhaustivité doivent être confirmées avec la compagnie.
- Sélection des cabines, numéros/prix visibles au zoom, fiche repliable, total de voyage, filtres et liste sélectionnable sans manipulation 3D.
- Proposition de une à quatre cabines proches sur un même pont pour le billet courant. Cette heuristique utilise les positions du plan, pas un relevé de distances réelles par les couloirs.
- Récapitulatif et confirmation de démonstration ; billet dans Mes voyages ; continuité avec le guidage et les demandes d’ouverture existantes.
- Disponibilités et demandes d’ouverture séparées par traversée dans PostgreSQL. Vérification du prix et de la capacité côté serveur.
- Comptes propres au prototype : inscription, connexion, profil et déconnexion. Mots de passe dérivés avec scrypt, sessions opaques stockées hachées côté serveur et limitation des tentatives. Les comptes sont activés uniquement en mode démonstration et restent indépendants de Corsica Club.

## Mise à jour locale

Les migrations et le seed ont été appliqués sur la base de développement sans effacer les réservations. Les Pods iOS ont été synchronisés pour ExpoGL et RNDateTimePicker. La signature, le bundle identifier et le minimum iOS existants ont été conservés.

Sur un autre poste, depuis la racine :

```sh
npm ci
npm run db:up
npm run db:migrate
npm run db:seed
```

Lancer ensuite l’API et Metro dans deux terminaux :

```sh
npm run dev:api
```

```sh
npm run dev:mobile
```

**Une nouvelle compilation native est nécessaire sur les deux plateformes**, car Expo GL et le calendrier ont été ajoutés. Fast Refresh ne les ajoute pas à un binaire déjà installé.

- iOS : ouvrir `apps/mobile/ios/CorsicaCabines.xcworkspace`, sélectionner le schéma et l’iPhone, puis `⌘R`. Les Pods de ce poste ont déjà été installés.
- Android : `npm run android`.

## Limites du prototype

- Aucun horaire, tarif, gabarit commercial, équipement de cabine, réservation ou compte n’est synchronisé avec Corsica Ferries.
- Les capacités, hublots, cabines adaptées et prix servent au scénario de démonstration ; le PDF seul ne confirme pas ces propriétés.
- Le modèle représente le navire et ses ponts de façon simplifiée, sans intérieur photoréaliste ni relevé dimensionnel certifié.
- Cloisons, cages d’escaliers, ascenseurs, sorties et garages sont relevés sur le plan général scanné du Mega Serena (voir [les sources](plans/SOURCES.md)) : positions approximatives, quatre cages décalées pour respecter les cabines SVG des ponts 7 et 8, gaines interrompues aux ponts de démonstration 4 à 6. Au pont 10, les roufs de la silhouette extérieure recouvrent les locaux relevés.
- La localisation et les itinéraires restent simulés ; pas de scan QR ni de suivi Bluetooth.
- L’optimisation et le paiement entre plusieurs titulaires indépendants ne sont pas implémentés. Le groupe de démonstration partage ses réservations par code ; ce mécanisme public n’est pas une autorisation de production.
- Pas de paiement, récupération de mot de passe, vérification d’adresse e-mail ni notifications push. Aucun envoi TestFlight.
- La confirmation ne collecte pas les informations et documents d’identité nécessaires à un véritable embarquement ; le billet indique sa nature de démonstration.
- Le fonctionnement visuel, les gestes 3D et les performances sur appareils restent à examiner lors d’une phase de tests autorisée.

## Sources et assets

- Numérotation : `packages/shared/src/ship-layout.ts`, transcrite depuis le [plan public conservé du Mega Regina](plans/mega-regina-plan-public.pdf) : relevé de démonstration affiché sur le Mega Serena, dont l’app montre la coque et les ponts 7, 8 et 11 d’après ses plans. Voir [les sources et limites du plan](plans/SOURCES.md).
- Modèle 3D : géométrie produite par le code dans `BoatScene.tsx`, à partir des coordonnées de démonstration.
- Chiffres du plan : formes plates produites depuis la police Helvetiker de Three.js r187, copiée depuis le dépôt officiel ; licence conservée dans `apps/mobile/src/assets/FONT-LICENSE.txt`.
- Aménagements : `apps/mobile/src/features/reservation/boat/ship-stairs.ts`, `ship-rooms.ts` et `ship-garage.ts` (types communs dans `ship-structure.ts`), rendus par `night-vessel-model.ts` et contrôlés par `npm run test:mobile-core`.
- Navigation et marque : conventions existantes, couleurs documentées dans DESIGN.md.

## Vérifications de cette itération

- `npm run typecheck` : réussi sur l’API, le mobile et le package partagé.
- `export:ios` et `export:android` : bundles JavaScript/Hermes exportés avec succès après les dernières modifications.
- Installation des Pods : réussie, ExpoGL 58.0.4 et RNDateTimePicker 9.2.1 présents.
- Migrations et seed locaux : exécutés avec succès.
- Unicité du relevé : 738 identifiants distincts pour 738 cabines.
- Aucune nouvelle compilation native complète, aucun test automatisé d’intégration et aucun essai visuel ou gestuel sur appareil n’ont été réalisés dans cette itération. Les tests historiques du socle ne valident pas ces nouveaux écrans.

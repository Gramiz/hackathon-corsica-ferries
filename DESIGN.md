# Corsica Ferries — direction de design validée

Direction : **Traversée de nuit**, troisième maquette choisie par Mathieu le 9 décembre 2026. Le livrable principal est une application web responsive, utilisable sur ordinateur et téléphone.

Ce document décrit le design cible. La refonte n’est pas encore implémentée ni vérifiée. L’état fonctionnel du socle est dans [ETAT-WEB.md](docs/ETAT-WEB.md).

## Référence visuelle

![Maquette de référence : Traversée de nuit](docs/design/traversee-de-nuit-reference.png)

Image de concept générée avec l’outil Image Gen intégré, puis choisie par l’utilisateur. Elle fixe l’ambiance, la composition et la hiérarchie. Le navire représenté, ses volumes intérieurs, ses inscriptions et ses accès ne constituent pas un relevé du bateau réel. Aucun modèle 3D exploitable n’est fourni par cette image. La référence est conservée dans le dépôt ; la scène du produit restera interactive.

## Intention

Le bateau est l’élément marquant de l’expérience. Le passager comprend où se trouve sa cabine, compare une proposition pour son groupe et retrouve les repères utiles à bord. L’interface encadre cette exploration avec peu de commandes, des informations lisibles et une action principale claire.

L’ambiance nocturne repose sur le bleu Corsica, une coque blanche et jaune, un éclairage doux et les cabines sélectionnées en jaune. Pour le hackathon, viser un bateau stylisé bien fini. La fidélité photographique de la maquette n’est pas un engagement de livraison.

## Identité et couleurs

Les couleurs de marque accompagnent tout le parcours. La scène de réservation adopte l’ambiance nocturne comme direction principale ; son apparence ne dépend pas uniquement du thème du système.

| Rôle cible | Couleur | Usage |
| --- | --- | --- |
| Bleu Corsica | `#252B6A` | Identité, navigation et surfaces structurantes |
| Jaune Corsica | `#FFED00` | Action principale, pont actif et sélection |
| Bleu de fond | `#101A3A` | Fond de l’expérience immersive |
| Surface secondaire | `#1C2850` | Fiches et panneaux |
| Texte principal | `#F4F6FC` | Titres et informations importantes |
| Texte secondaire | `#BCC7DF` | Informations complémentaires sur fond sombre |

Le texte des boutons jaunes est bleu Corsica. Le jaune reste ciblé pour préserver la hiérarchie. Les erreurs et les indisponibilités comportent un texte et un symbole ; la couleur seule ne porte pas l’information. Vérifier les contrastes sur les combinaisons réellement implémentées.

Ces valeurs sont des tokens cibles. Les tokens actuels de `apps/mobile/src/theme/index.ts` devront être alignés pendant la refonte.

## Typographie et composants

- Typographie système lisible, tailles et graisses cohérentes. Texte courant de 16 px environ, prix et numéros de cabine faciles à repérer.
- Grands titres réservés aux écrans de parcours ; sur la carte, le bateau conserve la priorité visuelle.
- Une action principale par état : rechercher, choisir une proposition, ajouter une cabine ou valider la sélection.
- Contrôles d’au moins 48 px de hauteur ou de zone interactive, avec états actif, désactivé et en cours.
- Regroupement par espacement, alignement et séparateurs discrets. Éviter les cartes imbriquées et les boutons ronds dispersés.
- Icônes cohérentes ; les commandes importantes ont un libellé visible ou un nom accessible explicite.

## Composition de l’écran du bateau

### Ordinateur

- Bandeau compact : retour, identité Corsica Ferries, trajet et nom du navire.
- À gauche : voyageurs, cabines sélectionnées, pont, couchages, prix et action principale.
- Au centre : véritable scène 3D interactive, occupant la majorité de l’écran. Bateau entier visible dans la vue initiale.
- À droite : sélecteur vertical de ponts, avec numéro, fonction et état actif. Les intitulés proviennent des données du navire.
- Commandes secondaires regroupées : vue 3D, vue Plan, liste des cabines, zoom et recentrage.

### Téléphone

- Bateau plein écran, retour et contexte de traversée compacts en haut.
- Sélecteur de pont compact, ouvrant au besoin la liste des niveaux.
- Fiche inférieure après consultation d’une cabine ou d’une proposition. Elle peut défiler et laisse une zone exploitable pour la carte.
- Total et action principale faciles à atteindre au pouce.
- Fonctionnalités conservées ; les colonnes deviennent des panneaux adaptés à la largeur disponible.

Le seuil actuel de 1000 px peut servir de point de départ pour les colonnes, à ajuster selon l’espace nécessaire. L’ouverture d’une fiche ne doit pas provoquer un changement brusque de zoom.

## Bateau 3D et interaction

Le modèle actuel sert de base pour travailler matériaux, coque, fenêtres et présentation des ponts. Les cabines restent interactives et reliées aux identifiants de réservation.

- Coque blanche, bande jaune et détails bleu Corsica ; détails utiles à la silhouette et au repérage.
- Lumière générale douce et fenêtres éclairées de façon économique. Aucun éclairage dynamique individuel requis pour chaque cabine.
- Choix d’un pont : les volumes qui masquent son intérieur s’écartent ou s’effacent ; la caméra accompagne le changement.
- Consultation d’une cabine : cadrage progressif, puis fiche. L’ajout à la sélection reste une action distincte.
- « Voyager ensemble » : cabines proposées mises en évidence simultanément, avec résumé du pont, de la capacité et du prix. Le choix reste modifiable.
- Services et accès identifiables au niveau de zoom utile ; leurs libellés ne doivent pas couvrir les cabines.
- Transitions répondant aux actions du passager, sans rotation automatique permanente ni animation décorative continue.

Conserver les gestes existants : glisser pour déplacer ; molette pour zoomer autour du pointeur ; clic droit ou Maj + glisser pour tourner ; déplacement à un doigt et zoom/rotation à deux doigts sur écran tactile. Flèches, plus/moins et recentrage disponibles au clavier.

## Les plans officiels ne sont pas encore disponibles

**L’absence des plans ne bloque pas la création de l’interface et de l’ambiance. Elle empêche de valider la disposition du bateau et les itinéraires.** Aucun bateau précis ne doit être considéré comme confirmé à partir de la seule maquette.

### À préparer maintenant

- Couleurs, typographie, boutons, fiches et panneaux.
- Composition ordinateur/téléphone et cohérence des écrans de recherche, résultats, récapitulatif et guidage.
- Matériaux et présentation d’un navire de démonstration.
- Gestes, caméra, transition de pont et mise en évidence de cabines proches.
- États de chargement, erreur réseau, indisponibilité, sélection et absence de proposition compatible.
- Séparation entre les données du navire et leur représentation visuelle.

Le catalogue actuel et les plans publics déjà présents dans le dépôt sont des supports provisoires. Conserver leur provenance et ne pas les présenter comme les plans attendus de l’organisateur. Signaler dans l’interface : « Plan de démonstration — disposition à confirmer ». Les prix et équipements fictifs restent également identifiés.

### À adapter à réception des plans

1. Identifier le navire, la version du plan, son orientation et la numérotation des ponts.
2. Relever contours, cabines et identifiants, portes, couloirs, escaliers, ascenseurs, services et sorties.
3. Vérifier les correspondances entre ponts et les passages réellement autorisés aux passagers.
4. Remplacer les données provisoires et adapter les volumes nécessaires sans refaire l’interface.
5. Recalculer les itinéraires et propositions de cabines proches à partir des passages validés.
6. Contrôler visuellement plusieurs cabines et trajets sur le plan fourni.

Un plan géométrique ne prouve pas à lui seul la capacité d’une cabine, ses équipements, son prix ou l’accessibilité d’un passage. Confirmer ces informations auprès de l’organisateur. Le nombre de ponts, les positions de restaurants et la numérotation dessinés dans la maquette ne sont pas des données à recopier.

### Organisation à respecter pendant l’implémentation

Les données doivent décrire le navire, ses ponts, leurs contours, les cabines, les lieux et le graphe des passages. La scène lit ces données ; les composants d’interface n’embarquent pas de positions ou d’intitulés propres au bateau provisoire. Préserver la correspondance entre identifiant de cabine, réservation et nœud de porte. Distinguer les données fictives des informations confirmées et conserver leur source.

## Cohérence du parcours

La même palette et les mêmes règles typographiques accompagnent recherche, sélection, récapitulatif et guidage. La scène immersive se concentre sur le bateau ; les formulaires privilégient lisibilité et progression.

L’intégration à une réservation existante reste une démonstration. La validation d’une sélection ne bloque pas une cabine et ne remplace pas la confirmation de réservation. Aucun paiement, billet ou raccordement officiel n’est promis par le design.

Le guidage conserve un départ choisi manuellement. La localisation automatique et les QR codes restent reportés. Un trajet calculé sur le graphe provisoire est un trajet de démonstration ; il ne constitue pas un guidage de sécurité ni un itinéraire d’évacuation validé.

Les applications natives restent hors du périmètre de cette refonte web. Leurs conventions de plateforme sont conservées, dont les onglets système Apple sur iOS.

## Accessibilité et performances

- Liste alternative utilisable sans manipulation de la scène 3D.
- Focus clavier visible, commandes nommées, sélection et disponibilité exprimées avec texte et symboles.
- Instructions de guidage textuelles, sans dépendance exclusive au son ou à la couleur.
- Respect de la réduction des animations : déplacements immédiats ou très courts, sans séparation animée imposée des ponts.
- Géométries partagées et cabines instanciées, peu de lumières, rendu à la demande et détails ajustés au zoom.
- Variante visuelle simplifiée si nécessaire pour conserver une navigation agréable.

Vérifier la fluidité dans Safari sur l’iPhone 14 de Mathieu, puis sur un navigateur Android. Les essais Chromium du socle précédent ne valident pas les performances de cette nouvelle direction. Ne pas annoncer une cadence d’images garantie sans mesure.

## Ordre de réalisation retenu

1. Refaire la structure de l’écran de sélection et les composants visuels.
2. Appliquer les matériaux nocturnes et améliorer le bateau de démonstration.
3. Ajouter les transitions de pont et la mise en évidence des propositions.
4. Décliner l’identité dans les autres écrans et vérifier petits écrans, clavier, lisibilité et performances.
5. Intégrer les plans officiels dès leur réception, puis vérifier les données et les trajets.

Pour la présentation de cinq minutes, le moment visuel principal est : **ouvrir le navire, choisir un pont, révéler les cabines proposées pour le groupe, puis valider la sélection**.

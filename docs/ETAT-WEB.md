# Navire interactif — état au 10 décembre 2026

Le sujet officiel demande une application web : choisir sa cabine lors de la réservation et se repérer à bord. Le web est désormais le livrable principal. Les projets iOS et Android restent dans le socle commun ; aucun simulateur n’est nécessaire pour développer le site.

## Refonte Traversée de nuit

La troisième maquette choisie par Mathieu est maintenant appliquée à l’écran web du bateau : palette nocturne, coque blanche et jaune, cabines ouvertes, éclairage léger, résumé à gauche et sélecteur de ponts à droite sur ordinateur. Sur téléphone, la sélection apparaît dans une fiche inférieure. Un repère jaune portant les identifiants sélectionnés relie la proposition au navire.

La scène reste interactive et utilise les données de démonstration en attendant les plans officiels. Le fond marin est une texture générée dont la provenance figure dans `apps/mobile/public/images/SOURCES.md`. La revue visuelle et les limites sont consignées dans [design-qa.md](../design-qa.md).

## Fonctionnel

- Application responsive : navigation web, date au format navigateur, bateau plein écran, fiche latérale sur ordinateur et inférieure sur téléphone.
- Rendu WebGL navigateur, isolé du rendu Expo GL natif, avec commandes souris, clavier et tactiles. Géométrie des cabines instanciée, texte fusionné et rendu à la demande.
- Cabines : consulter la fiche puis ajouter/retirer explicitement, jusqu’à quatre cabines ; disponibilité, capacité et besoin d’au moins une cabine adaptée vérifiés.
- Voyager ensemble : budget total des cabines, nombre de cabines, pont et hublots ; jusqu’à trois propositions sur un même pont. La proximité utilise le graphe des couloirs, puis les positions pour départager. Les trajets bloqués et les escaliers sont exclus lorsqu’un trajet adapté est demandé. Aucun optimum global ni distance réelle ne sont promis.
- Restaurants, salons, services, accès et sorties consultables depuis « À bord ».
- Démonstration d’intégration : contexte de réservation typé → choix sur le bateau → validation API → résultat retourné à la réservation. Le prix est recalculé côté serveur. La validation ne réserve ni ne bloque les cabines ; la confirmation ultérieure vérifie à nouveau la disponibilité.
- Guidage : départ choisi manuellement, trajet sans escalier et prise en compte des incidents. La position du passager n’est pas suivie.
- CORS configurable pour l’API navigateur, avec origines autorisées explicitement.

## Parcours de présentation

1. Accueil → « J’ai déjà une réservation » : exemple d’une famille de six voyageurs.
2. « Choisir sur le bateau » → « Voyager ensemble » → deux cabines, budget 180 €.
3. Comparer les propositions, choisir, consulter la fiche et continuer.
4. Montrer le retour des identifiants et du total cabines dans la réservation en cours.
5. Présenter le guidage depuis un repère choisi manuellement et le traitement d’un incident.

Le scénario est une simulation d’intégration. Aucun système officiel Corsica Ferries, paiement ou billet réel n’est connecté.

## Vérification

- TypeScript sur les trois workspaces.
- 11 tests partagés : propositions, routage et contrat de sélection.
- 6 tests de caméra : ancrage zoom/rotation, cadrage des fiches et panneau bureau.
- 9 tests API avec PostgreSQL dans un schéma temporaire isolé : disponibilité concurrente, rôles, sélection sans réservation, prix serveur, événements et CORS.
- Parcours navigateur Chromium : propositions pour six voyageurs, retour de sélection validée à 123 €, récapitulatif à 326 €, commandes souris/clavier et consultation de lieux. La refonte a été contrôlée aux formats 1488 × 1058, 390 × 844 et 576 × 725, sans débordement horizontal observé.
- Export web statique ; les captures et journaux de travail restent dans `tmp/`, ignoré par Git.

## Suite prévue

Attendre les plans fournis par l’organisateur, puis adapter cabines, repères, accès et graphe des passages. Les coordonnées, capacités, équipements et prix actuels sont schématiques ou fictifs. Vérifier Safari/iPhone réel, gestes tactiles, lecteurs d’écran et fluidité avant la présentation. QR codes et localisation automatique sont reportés. Hébergement et raccordement aux outils de l’entreprise restent à définir avec leurs interfaces réelles.

Les commandes de développement, d’export et de connexion depuis un téléphone sont dans le README.

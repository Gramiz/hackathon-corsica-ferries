# Recherche — réservation Corsica Ferries et sélection 3D

Recherche du 7 décembre 2026. **Document de préparation : les propositions ne sont pas encore implémentées ni validées par l’équipe.**

## 1. Périmètre et méthode

Exploration du site public dans le navigateur : accueil en largeur mobile, saisie des prestations, calendrier, résultats d’une recherche en aller simple, sélection d’une traversée, catégories de cabines, dimensions du véhicule, connexion et formulaire d’inscription. Consultation complémentaire des pages officielles sur le check-in, l’app existante, les cabines et l’assistance.

Une recherche de consultation a été effectuée pour le 15 décembre 2026. Aucun compte n’a été créé, aucune identité saisie, aucun paiement ni achat réalisé. Le parcours a été parcouru jusqu’aux prestations ; les écrans finaux de paiement et de confirmation n’ont pas été exécutés. Ce document est une recherche produit, pas une validation complète de l’accessibilité ou du fonctionnement à bord.

## 2. Parcours réellement observé

### Recherche et choix de traversée

Sur l’accueil consulté, la recherche commence par une zone et un sens de traversée, les dates, puis les quantités de voyageurs, de véhicule et de cabine. Les résultats proposent des départs avec horaires, tarifs et filtres de ports. La sélection porte donc d’abord sur une traversée ; ce n’est pas un catalogue de bateaux à choisir indépendamment. [Accueil officiel](https://www.corsica-ferries.fr/).

Le tunnel observé sépare ensuite les prestations, les renseignements des voyageurs, le règlement et la confirmation. Le paiement et la confirmation sont ici documentés par le parcours affiché et les explications officielles, sans transaction effectuée. [Fonctionnement de la réservation, section 5.3](https://www.corsica-ferries.fr/conditions-generales.html).

**Conséquence proposée :** nous pouvons afficher directement des ports de départ et d’arrivée dans l’app pour être plus explicites, tout en conservant une entrée souple par destination pour les voyageurs indécis. C’est une adaptation de l’expérience, pas la reproduction exacte du premier formulaire du site.

### Voyageurs et véhicules

Les voyageurs sont distingués par tranches d’âge, avec les animaux déclarés séparément. Le formulaire véhicule permet de renseigner la catégorie, la marque, le gabarit et un éventuel élément tracté. La FAQ confirme **un seul véhicule par réservation** et jusqu’à neuf passagers avec un véhicule. Deux voitures nécessitent donc des billets distincts. Elle prévoit également de partager une cabine avec des voyageurs d’un autre billet. [FAQ des prestations](https://www.corsica-ferries.fr/faq/reservation-vehicule.html).

**Conséquence proposée :** ne pas construire un simple compteur « trois voitures sur un billet ». Modéliser un groupe qui relie plusieurs réservations. Notre différenciation doit porter sur le placement de plusieurs cabines proches et la coordination du groupe, pas sur la seule invitation d’autres passagers dans une cabine.

### Catégorie et emplacement de cabine : deux moments différents

La compagnie distingue la réservation d’un type de cabine et le choix de son emplacement au check-in, annoncé à partir de sept jours avant le départ. La carte d’embarquement indique ensuite la cabine et le pont. [Check-in officiel](https://www.corsica-ferries.fr/checkin.html).

Les types et aménagements diffèrent selon les navires. Des cabines pour les personnes à mobilité réduite et pour les voyageurs avec chien sont prévues ; une cabine ne convient pas automatiquement à tous les besoins. [Présentation des cabines](https://www.corsica-ferries.fr/ferries/traversee-ferry.html).

**Deux usages à prévoir pour la 3D :**

- À la réservation : explorer l’emplacement des catégories et comprendre les différences ; distinguer une préférence d’un numéro effectivement attribué.
- Au check-in : choisir un emplacement précis si cette opération est ouverte et autorisée par la compagnie.

Pour le hackathon, un scénario peut commencer au check-in pour permettre immédiatement une sélection exacte. Si nous choisissons d’attribuer les numéros dès l’achat dans le prototype, il faudra présenter cela comme une évolution proposée du fonctionnement actuel.

### Connexion et création de compte

La connexion observée accepte un identifiant client et un mot de passe, avec récupération du mot de passe et options Google/Facebook. L’inscription consultée demande aussi des coordonnées et informations personnelles, au-delà des seuls identifiants. [Inscription Corsica Club](https://www.corsica-ferries.fr/corsica-club/creer-mon-compte/).

L’exploration de la recherche et des prestations était possible sans connexion. Cela ne démontre pas à elle seule toutes les conditions de finalisation d’un achat sans compte.

**Proposition pour l’app :** garder la recherche accessible, proposer connexion/inscription au moment utile, préserver le panier au retour et préremplir les voyageurs connus. Présenter clairement la différence entre le titulaire du compte et les passagers du billet. Ne pas reprendre tous les champs d’identité sur chaque écran.

Le backend actuel possède des sessions de démonstration ; il n’intègre pas une authentification Corsica Club. Un futur compte propre au prototype ne sera pas un compte connecté au site officiel sans une intégration autorisée.

## 3. Ce que l’app officielle fait déjà

La page officielle de l’app iOS/Android annonce la gestion des voyages, la carte d’embarquement, des notifications, le repérage de la cabine et la localisation dans le navire grâce à des QR codes, y compris pour retrouver son véhicule. Ce sont des fonctionnalités annoncées par la compagnie, pas des essais réalisés à bord pendant cette recherche. [App officielle](https://www.corsica-ferries.fr/voyage/iphone-corsica-ferries.html).

Le site propose également un accès à une recherche assistée par IA depuis son accueil. L’assistant de réservation générique ne constitue donc pas, à lui seul, un positionnement distinctif.

**Notre promesse à travailler :** comprendre sa cabine dans le bateau, placer son groupe intelligemment et rejoindre sa cabine avec un parcours adapté. La nouveauté réelle de ces propositions reste à confronter à l’app existante et au brief des organisateurs.

## 4. Proposition de parcours mobile

Cette organisation est une recommandation à discuter avant de modifier le front.

| Étape | Ce que le passager fait | Ce que l’interface doit rendre clair |
| --- | --- | --- |
| Rechercher | Choisir les ports, dates, voyageurs, véhicule et besoins d’assistance | Résumé court, dates aller/retour distinctes, un véhicule par billet |
| Comparer | Choisir un départ | Horaires, durée, arrivée le lendemain, tarif correspondant aux voyageurs et au véhicule |
| Comprendre le bateau | Ouvrir la vue 3D du navire prévu | Nom et plan du navire liés au départ ; ne pas présenter un navire non confirmé comme certain |
| Choisir sa cabine | Comparer les cabines compatibles ou choisir un numéro au check-in | Capacité, catégorie, prix, pont, disponibilités, préférence ou attribution réelle |
| Voyager ensemble | Relier plusieurs billets et répartir les cabines | Proximité et besoins satisfaits, limites de disponibilité, consentement des membres |
| Finaliser | Vérifier les voyageurs et le récapitulatif | Coût de traversée et de cabine distincts, total, réservation en cours ou confirmée |
| Préparer l’embarquement | Retrouver son billet et sa cabine attribuée | Informations essentielles disponibles rapidement, étape suivante explicite |
| Rejoindre la cabine | Indiquer sa position via un repère puis suivre l’itinéraire | Pont actuel, prochain changement de pont, incident, accessibilité et assistance |

### Navigation proposée

Quatre onglets : **Réserver**, **Mes voyages**, **Mon groupe**, **Compte**. Conserver la barre d’onglets native Apple sur iOS et les comportements adaptés sur Android.

La carte du bateau appartient au voyage sélectionné. Elle reste accessible depuis la sélection de cabine et depuis le billet ; elle n’impose pas de choisir une cabine avant d’avoir défini une traversée. Dans « Mes voyages », proposer aussi de retrouver une réservation existante afin d’aller directement au cœur du sujet du hackathon.

La sélection 3D peut occuper presque tout l’écran, avec une fiche de cabine en bas. Le retour système et les gestes habituels restent disponibles. Les formulaires ordinaires restent simples et natifs.

## 5. Concept de la sélection 3D

### Interaction principale

1. Afficher le bateau sous un angle fixe lisible, avec son orientation avant/arrière.
2. Isoler un pont par un sélecteur. Les ponts au-dessus s’écartent ou deviennent transparents pour exposer les cabines.
3. Permettre un zoom et une rotation limités, avec une action pour recentrer la vue.
4. Toucher une cabine : la caméra la cadre et sa fiche apparaît sans perdre le contexte du pont.
5. Afficher son numéro lorsque pertinent, sa capacité, sa catégorie, son prix et les équipements réellement renseignés.
6. Faire correspondre immédiatement la sélection dans la 3D, la liste accessible et le récapitulatif.

La vue éclatée des ponts apporte la compréhension spatiale. Une visite photoréaliste des couloirs demanderait beaucoup plus d’assets et n’est pas nécessaire pour démontrer la réservation.

### Disponibilités et prix

Les états doivent rester reconnaissables sans dépendre uniquement de la couleur : disponible, indisponible, sélectionnée, temporairement retenue et attribuée. Afficher une légende et un texte dans la fiche. Éviter de superposer des centaines de prix sur la vue générale ; montrer ceux du pont ou des cabines visibles, puis le détail de la sélection.

Séparer le supplément cabine du prix total du voyage. Définir les disponibilités par traversée, pas pour tout le navire indépendamment de la date. Une cabine touchée n’est pas encore réservée : la validation serveur doit déterminer si elle est toujours disponible.

### Préférences utiles

- Voyager à proximité de son groupe.
- Respecter une capacité minimale et un budget.
- Obtenir une cabine avec hublot ou adaptée à un besoin précis.
- Réduire la distance à un ascenseur compatible avec le parcours demandé.

Une proximité avec un ascenseur ne prouve pas l’accessibilité d’une cabine. Les contraintes de cabine et d’itinéraire doivent être vérifiées séparément. Ne pas inventer une note de bruit, de mouvement ou une vue réelle depuis le hublot à partir du seul plan.

## 6. Deux fonctionnalités à mettre en avant

### Placement du groupe entre plusieurs billets

Un groupe regroupe plusieurs réservations, chacune avec ses voyageurs et son éventuel véhicule. L’app propose un ensemble de cabines selon la proximité, la capacité, les besoins d’accessibilité et le budget. Elle explique le résultat : même pont, distance estimée par les couloirs, ou compromis nécessaire si aucune combinaison idéale n’est disponible.

La mesure doit utiliser les passages réellement autorisés, pas seulement la distance en ligne droite entre deux chambres. Les contraintes essentielles priment sur la proximité. L’utilisateur peut ajuster la proposition dans la vue 3D et confirmer l’ensemble.

Un code de groupe ne doit pas exposer les informations personnelles ou autoriser les changements de billet de tous les membres. Pour une intégration réelle, il faut définir les droits et la confirmation de chaque titulaire.

### Parcours accessible jusqu’à la cabine et coordination d’assistance

Le voyageur précise ses besoins fonctionnels : sans escalier, informations textuelles, audio ou besoin d’accompagnement. Un incident sur un ascenseur entraîne une nouvelle proposition compatible, ou une demande d’assistance lorsqu’il n’existe plus d’itinéraire adapté.

La compagnie indique déjà prévoir des cabines adaptées et des modalités d’assistance. Notre proposition doit donc montrer la continuité entre les préférences, la cabine retenue et l’itinéraire, plutôt que présenter l’existence de cabines PMR comme une invention. [Informations voyageurs](https://www.corsica-ferries.fr/voyage/infos-ferry-corse.html).

Les informations importantes existent en texte ; l’audio et les vibrations les complètent. La 3D ne doit jamais constituer le seul moyen de réserver ou d’être guidé. Prévoir une liste compatible VoiceOver/TalkBack, de grandes tailles de texte et un mode avec mouvements réduits.

## 7. Localisation et steward : ce qui reste à confirmer

Un QR code peut fournir un point de départ connu. Il ne prouve pas ensuite la position continue d’une personne qui marche. Le prototype peut afficher le dernier repère confirmé, demander un nouveau scan à un changement de pont ou proposer un scénario de déplacement explicitement simulé.

Ne pas promettre un suivi précis par GPS à l’intérieur du bateau. Le Bluetooth demanderait une infrastructure et un calibrage dont nous ne disposons pas encore.

La recherche n’a pas confirmé une procédure universelle imposant qu’un steward ouvre chaque cabine. Vérifier ce point mercredi, navire par navire. En attendant, concevoir une demande d’accès ou d’assistance plutôt qu’affirmer un déverrouillage numérique.

L’affectation d’une demande peut être automatique selon la zone et la disponibilité de l’équipage, sans obliger à accepter chaque porte individuellement. Les états doivent rester honnêtes : demande envoyée, reçue, affectée, agent en route, accès effectué. Ne pas afficher un agent en route sur la seule base d’un envoi réseau.

## 8. Piste technique pour la 3D

Conserver React Native/Expo et les composants natifs de navigation. La piste privilégiée est **Three.js avec React Three Fiber via son entrée native**, reposant sur `expo-gl`. Le support React Native est documenté ; les versions du renderer doivent correspondre à celles de React. La compatibilité de l’ensemble avec notre projet exact devra être vérifiée avant généralisation. [Installation React Three Fiber](https://r3f.docs.pmnd.rs/getting-started/installation), [Expo GLView](https://docs.expo.dev/versions/latest/sdk/gl-view/).

| Option | Intérêt | Conséquence pour notre projet |
| --- | --- | --- |
| Scène 3D native légère | Ponts séparables, sélection de cabines, caméra contrôlée | Piste recommandée ; nécessite une nouvelle compilation native après ajout du moteur |
| Plan en perspective avec volumes simples | Plus rapide pour une première maquette de l’interaction | Utile pour valider la composition ; ne pas le présenter comme une 3D libre s’il ne l’est pas |
| Visite intérieure photoréaliste | Immersion | Beaucoup d’assets et d’optimisation ; à envisager après le parcours principal |

Prévoir un modèle extérieur léger et des ponts construits à partir des données de cabine. Garder les gestes, boutons, fiches, prix et textes dans l’interface React Native au-dessus ou à côté du rendu 3D. Ne pas dessiner toute l’interface dans la scène.

Pour rester fluide : réduire la complexité géométrique, éviter les ombres coûteuses, ne rendre que les ponts utiles, limiter les libellés, suspendre le rendu lorsque l’écran est masqué et privilégier le rendu à la demande lorsque la vue est immobile. Ce sont des objectifs de conception, pas des performances mesurées aujourd’hui.

## 9. Données nécessaires

Les plans publics déjà enregistrés restent un point de départ. Le Mega Regina est un candidat de démonstration car ses cabines sont numérotées individuellement sur le document étudié. Cela ne confirme ni la géométrie actuelle complète ni ses dimensions exactes. [Sources des plans conservés](plans/SOURCES.md).

Pour chaque jeu de données, prévoir :

- Le navire et la version de son plan.
- Les ponts, contours, cabines, couloirs, passages et connexions verticales.
- Les catégories, capacités et équipements vérifiés ou marqués comme fictifs.
- Le départ concerné, les prix et les disponibilités correspondantes.
- La catégorie achetée, la préférence exprimée et le numéro finalement attribué.
- Les réservations reliées au groupe, sans mélanger leurs titulaires et paiements.
- Les repères de localisation et les incidents actifs.

Les CGV prévoient une réattribution d’installation en cas de changement de navire : l’app doit savoir mettre à jour le plan et signaler une nouvelle affectation. [Conditions de transport](https://www.corsica-ferries.fr/conditions-generales.html).

Des données fictives cohérentes suffisent à la démonstration. Un PDF public n’apporte pas les tarifs, l’inventaire réel ou une API commerciale. Aucune intégration officielle de réservation ou de compte n’est confirmée.

En mode hors connexion, nous pouvons viser la consultation du billet, du plan et d’un itinéraire enregistré. Une réservation ou une demande d’assistance devra afficher qu’elle attend le réseau plutôt que prétendre être confirmée ou transmise.

## 10. Direction visuelle proposée

Conserver les couleurs déjà relevées et présentes dans le projet : jaune et bleu profond. Employer le jaune sur les actions et sélections importantes, avec une typographie système et des surfaces plus calmes autour de la carte. Garder une hiérarchie claire et le même vocabulaire du début à la fin.

Le moment visuel fort est le passage du bateau entier au pont, puis à la cabine. Les formulaires, la connexion et le billet doivent être immédiatement compréhensibles. Éviter une animation de caméra permanente qui gênerait la sélection, la lecture ou les personnes sensibles au mouvement.

## 11. Périmètre conseillé pour deux jours et cinq minutes de démonstration

Préparer un parcours complet mais court, une traversée de démonstration et un navire détaillé. Montrer plusieurs résultats réalistes sans modéliser toute la flotte. Précision ultérieure de l’utilisateur : représenter toutes les cabines du navire retenu, sur ses ponts inférieurs et supérieurs, dans une vue 3D plein écran. Ce périmètre remplace la proposition initiale limitée à une vingtaine de cabines et nécessite un relevé complet du plan. Voir [la définition des écrans](ECRANS-RESERVATION-3D.md).

Priorité : réservation compréhensible, exploration 3D, placement du groupe, billet, puis guidage adapté avec incident et assistance. Prévoir les écrans de connexion/inscription dans la conception, tout en décidant explicitement si la démonstration utilise un compte propre au prototype ou une session de démo.

Ne pas laisser la refonte de tout le moteur commercial, les options secondaires et la création de modèles de tous les bateaux absorber le temps prévu pour la cabine et son accès.

Scénario de présentation proposé :

1. Recherche rapide et choix d’un départ — 35 s.
2. Exploration du bateau et choix de cabine en 3D — 75 s.
3. Placement d’un groupe réparti sur plusieurs billets — 50 s.
4. Billet, repère à bord, incident et guidage accessible — 75 s.
5. Coordination avec l’équipage et valeur apportée — 35 s.
6. Marge pour transitions ou question — 30 s.

## 12. Questions à résoudre avec le brief du hackathon

1. Le sujet porte-t-il sur l’achat du voyage entier, l’ajout d’une cabine à un billet existant ou son attribution au check-in ?
2. Quand le navire et le numéro de cabine sont-ils suffisamment confirmés pour permettre la sélection ?
3. Quels plans et inventaires sont disponibles, et avec quels droits d’utilisation ?
4. Comment sont réellement ouvertes les cabines sur le navire retenu ?
5. Quels repères de localisation et outils d’équipage sont déjà présents ?
6. Les API de réservation, de compte et de check-in seront-elles accessibles ?

Prochaine étape proposée : définir les écrans de recherche, de résultats et de sélection 3D avant de modifier le front.

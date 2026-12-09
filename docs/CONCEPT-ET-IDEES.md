# Corsica Ferries — sauvegarde du concept et des idées

Dernière mise à jour : 6 décembre 2026.

## Contexte et objectif

- Sujet communiqué : « Corsica Ferries : conception d’une application pour faciliter la réservation de cabine et leur localisation. »
- Application souhaitée sur iOS et Android.
- Quatre autres équipes concurrentes.
- Début du hackathon annoncé pour mercredi soir ; le brief détaillé sera alors disponible.
- Phase initiale : discussion et préparation. Le développement du socle a été autorisé et commencé le 7 décembre : application Expo, API Fastify, PostgreSQL, types et moteur de trajet partagés. Voir le README pour le lancement et les limites de cette première version.
- Ambition : un parcours très soigné et deux fonctionnalités fortes, utiles et faciles à démontrer.
- L’originalité des idées reste à vérifier : on ne peut pas garantir que les organisateurs ou d’autres équipes n’y ont pas pensé.
- Des données fictives cohérentes sont explicitement autorisées pour le hackathon : bateau, cabines, prix, couchages, équipements et incidents. Le manque de données réelles ne doit pas bloquer l’exploration.

## Derniers arbitrages de la discussion

- « Rapprochez nos réservations » fait partie de Voyager ensemble ; ce n’est pas une fonctionnalité phare supplémentaire.
- Le recalcul du trajet après un obstacle ou une indisponibilité est retenu.
- L’aide sans parole doit être explorée comme un parcours d’accessibilité : personnes aveugles ou malvoyantes, sourdes ou malentendantes, ou ayant des difficultés à parler.
- « Je suis perdu » exige une vraie réflexion sur la localisation à l’intérieur du bateau. Aucun moyen technique n’est encore choisi.
- La configuration détaillée des cabines peut être démontrée avec des données inventées et annoncées comme telles.
- Des plans publics réels ont été trouvés et conservés dans [docs/plans](plans/SOURCES.md). Le plan du Mega Regina montre des cabines numérotées individuellement : candidat proposé pour la carte du prototype. Le navire n’est pas encore choisi définitivement.
- Contraintes ajoutées : deux jours de développement pendant le hackathon et cinq minutes de présentation.
- Cibles : iOS et Android ; barre d’onglets native Apple en bas sur iOS.
- Compétences indiquées : React/TypeScript et Swift/SwiftUI ; Flutter écarté.
- [Choix technique et plan de développement](STACK-ET-PLAN-DEV.md) : React Native + Expo, NativeTabs, plan SVG, Node.js/TypeScript + Fastify, PostgreSQL et WebSocket. Supabase est explicitement écarté ; la création du socle a été autorisée.

## Plans réels trouvés

- [Recherche, sources et limites des plans](plans/SOURCES.md).
- [Plan public du Mega Regina](plans/mega-regina-plan-public.pdf) : cabines numérotées individuellement sur les ponts 4, 5 et 6, couloirs et accès verticaux visibles.
- [Plan public du Pascal Lota](plans/pascal-lota-plan-public.pdf) : organisation des ponts et plages de numéros de cabines par zone.
- Proposition : utiliser une géométrie de référence réelle et des prix, disponibilités et incidents fictifs pour la démonstration.
- Les métadonnées des PDF datent de 2022 et 2017 respectivement ; l’actualité des aménagements devra être confirmée. Ces documents ne suffisent pas à certifier l’accessibilité des passages ni à localiser les passagers.

## Parcours principal souhaité

1. Consulter une carte interactive du bateau et changer de pont.
2. Identifier les cabines disponibles et déjà réservées, et consulter les prix.
3. Toucher une cabine pour afficher ses caractéristiques et son prix total.
4. Réserver et retrouver son billet dans l’application.
5. Une fois à bord, obtenir un itinéraire vers sa cabine.
6. Si l’ouverture nécessite un steward, signaler son arrivée à l’équipage.

Pour la démonstration, les disponibilités, tarifs et règles d’attribution peuvent provenir d’un jeu de données fictif cohérent. Une intégration réelle dépendra des accès fournis par les organisateurs. Une sélection ne constitue pas une réservation confirmée.

## Piste retenue : arrivée coordonnée avec l’équipage

### Intention

Éviter au passager de chercher un steward et permettre à l’équipage de regrouper les ouvertures dans une même zone.

### Fonctionnement proposé

- Le passager lance « Je rejoins ma cabine ».
- L’application le guide depuis un point de départ identifié.
- Son arrivée peut être confirmée par « Je suis devant » ou par un QR code à un emplacement connu.
- La demande est affectée automatiquement au steward ou à l’équipe responsable de la zone.
- Aucune acceptation individuelle de chaque demande n’est prévue par défaut.
- L’interface équipage regroupe les demandes par pont et couloir.
- Une seule demande active existe par cabine, même si plusieurs occupants utilisent l’application.
- Le steward indique les ouvertures effectuées ; les demandes correspondantes quittent sa liste.
- Un bouton facultatif « Commencer la tournée » permet de prévenir plusieurs cabines en une seule action.

### Messages honnêtes côté passager

- « Envoi en cours » tant que la transmission n’est pas confirmée.
- « Votre arrivée a été signalée à l’équipage » après réception confirmée.
- « Un steward est en route dans votre couloir » uniquement après une action ou une information réelle de l’équipage.
- Ne pas afficher un délai précis sans estimation fiable.

### Points à confirmer

- L’ouverture par un steward s’applique-t-elle au navire du projet ?
- Quels outils l’équipage possède-t-il et comment les zones sont-elles réparties ?
- Quand déclencher le signalement pour éviter les demandes prématurées ?
- Comment traiter un départ du passager, une demande abandonnée ou un retard ?
- Quel réseau permet de transmettre les demandes à bord ?

## Piste retenue : Voyager ensemble

### Intention

Permettre à des familles ou amis de trouver et réserver plusieurs cabines proches, selon les besoins et budgets de chacun.

### Fonctionnement proposé

- Création d’un groupe et invitation par lien.
- Saisie des voyageurs, du budget et des contraintes pour chaque cabine.
- Proposition de plusieurs ensembles de cabines compatibles.
- Affichage des choix sur un plan commun avec le prix de chaque cabine.
- Validation des choix par les participants.
- Une personne peut finaliser la réservation dans une première version ; les paiements séparés sont une extension possible.

### Détail différenciant

La proximité doit correspondre au trajet praticable dans les couloirs et entre les ponts. Deux cabines visuellement voisines peuvent nécessiter un détour si une cloison les sépare.

L’application doit expliquer les compromis et signaler si aucune combinaison ne respecte une contrainte indispensable.

### Extension du même concept : rapprocher des réservations existantes

Des proches ayant réservé séparément associent leurs réservations. L’application cherche une combinaison plus proche et propose les changements pour validation. Pour le hackathon, les réservations et les modifications peuvent être fictives. Cette extension reste rattachée à Voyager ensemble.

## Piste retenue : guidage qui réagit aux obstacles

- L’équipage signale un ascenseur indisponible ou un couloir fermé.
- Les itinéraires affectés sont recalculés depuis la dernière position suffisamment fiable.
- Les besoins d’accès restent prioritaires : un trajet sans escalier ne devient pas un trajet par escalier après une panne d’ascenseur.
- Si aucun trajet compatible n’existe, l’application propose une assistance au lieu d’inventer un passage.
- Les nouvelles instructions utilisent les modalités du passager : texte, audio, affichage visuel et vibrations de notification.
- Un incident et les états des équipements peuvent être fictifs pour la démonstration.

Moment de démo : une personne ferme un passage sur l’interface équipage ; le trajet change sur le téléphone passager, avec une explication compréhensible.

## Piste à développer : accessibilité sur tout le parcours

Privilégier des besoins concrets et des préférences modifiables plutôt qu’une simple étiquette de handicap.

- Personne aveugle ou malvoyante : lecteur d’écran, alternative à la carte, consignes audio, repères identifiables et possibilité de demander un accompagnement.
- Personne sourde ou malentendante : toutes les informations utiles accessibles en texte et visuellement, avec vibrations de notification facultatives.
- Personne ayant des difficultés à parler : demandes prédéfinies ou saisie de texte, réponses écrites de l’équipage, aucune étape imposant une conversation orale.
- Besoins combinés : modalités configurables ; l’audio seul et la couleur seule ne suffisent pas.
- Un bouton d’assistance doit être accessible sans savoir lire le plan.
- Le repérage initial doit aussi être accessible : un QR code à trouver visuellement ne peut pas être la seule solution pour une personne aveugle.
- Ne pas promettre un guidage autonome au pas près tant que la précision et l’orientation ne sont pas démontrées. Les vibrations peuvent confirmer une étape sans prétendre fournir seules une direction fiable.

## Localisation à bord : options à évaluer

Objectif : connaître le bon pont et le bon segment de couloir pour produire des instructions utiles. Le choix technique reste ouvert.

### Points fixes par QR code

Chaque code correspond à un emplacement du plan. Le scan fournit une position confirmée à cet instant. Des scans successifs remettent à jour la position, sans constituer un suivi continu. Cette approche est déjà décrite par Corsica Ferries ; elle sert de base pratique, pas de nouveauté revendiquée.

### Balises Bluetooth pour estimer une zone

Des balises à des emplacements connus peuvent aider le téléphone à estimer sa proximité avec une zone. Un prototype pourrait tester cette détection et son articulation avec le plan. La précision, l’identification du pont, la compatibilité des téléphones et les effets de l’environnement devront être mesurés. Une simple balise Bluetooth ne garantit pas la localisation exacte devant une porte.

### Repères NFC accessibles en complément

Un repère tactile à un emplacement standardisé pourrait aider à trouver une étiquette à lire avec un téléphone compatible. Le geste fournit alors un point connu, sans suivi continu. La facilité à découvrir et utiliser le repère doit être testée avec les personnes concernées.

### Orientation de prototype proposée, sans décision définitive

- Démontrer réellement la localisation à un point fixe avec un QR code ou un repère adapté.
- Tester une détection de proximité Bluetooth si le matériel et le temps le permettent.
- Autoriser un déplacement simulé et explicitement identifié pour démontrer les incidents, les parcours et la coordination à bord.
- Distinguer une position mesurée, une dernière position confirmée et une position simulée.
- Le GPS seul n’est pas une base fiable à promettre pour identifier le pont et le couloir à l’intérieur du bateau.

## Direction UX/UI discutée, encore provisoire

- Carte 2D lisible, changement de pont et zoom fluide.
- Prix affichés selon le niveau de zoom pour éviter la surcharge.
- Fiche de cabine en bas de l’écran : photo, équipements, capacité, prix total et action principale.
- Disponibilité compréhensible sans dépendre uniquement des couleurs.
- Alternative en liste pour choisir sans manipuler une carte.
- Gros boutons, textes agrandissables, contrastes et prise en charge des lecteurs d’écran.
- Accueil adapté à l’étape : choisir, présenter son billet, rejoindre sa cabine, signaler son arrivée.
- Accessibilité intégrée à la réservation et au guidage ; la voix est un éventuel complément.
- Les animations doivent aider à comprendre une sélection, un changement de pont ou un trajet.

## Contraintes techniques à garder en tête, sans choisir de stack

- Un téléphone seul ne fournit pas automatiquement une localisation précise dans les couloirs et sur le bon pont.
- Un QR code identifie un point au moment du scan ; il ne fournit pas un suivi continu ensuite.
- Le plan, le billet et les instructions peuvent être préchargés pour rester consultables sans Internet.
- L’envoi à l’équipage, la réservation et les disponibilités actualisées nécessitent une connexion à un service, éventuellement sur le réseau local du bateau.
- Un statut de transmission doit refléter la réception réelle, y compris si une demande attend le retour du réseau.
- Ne pas montrer la position des membres d’un groupe sans leur accord.
- Pour le hackathon, un seul navire, quelques ponts et des données de démonstration clairement annoncées peuvent suffire.

## Nouvelles idées « waouh » à explorer

Ces idées sont un réservoir de possibilités, pas une liste à tout développer. Les difficultés sont relatives et dépendent des données fournies.

### 1. Tester son trajet avant de payer

Au moment de choisir une cabine, lancer un aperçu du parcours depuis une entrée connue : changements de pont, ascenseur, couloirs et repères. Les contraintes du voyageur influencent le trajet et rendent les compromis visibles avant l’achat.

- Effet de démo : changer de cabine modifie immédiatement le parcours affiché.
- Intérêt : choisir aussi selon l’accès, pas seulement la photo et le prix.
- Difficulté : moyenne ; nécessite un plan de circulation exploitable.
- Données de démo : un plan et des dimensions fictifs cohérents peuvent être créés. Les présenter comme ceux du bateau de démonstration, sans les attribuer à un navire réel.

### 2. « Rapprochez nos réservations » — fusionné avec Voyager ensemble

Un groupe a déjà réservé plusieurs cabines dispersées. L’application cherche une nouvelle combinaison parmi les disponibilités, puis présente les changements nécessaires, les prix et les compromis pour validation.

- Effet de démo : les cabines du groupe se rapprochent sur la carte en une proposition expliquée.
- Intérêt : aider aussi après la réservation initiale.
- Difficulté : élevée si les modifications doivent être réelles ; moyenne avec un scénario simulé.
- Limite : aucune modification ni supplément sans confirmation et sans respecter les règles commerciales.
- Statut : extension de la réservation en groupe déjà discutée, pas une nouvelle fonctionnalité indépendante.

### 3. « Je suis perdu » avec aide située — localisation à concevoir

Un bouton permet de scanner le repère le plus proche ou de choisir un lieu connu. L’application recalcule le trajet et peut transmettre à l’équipage ce dernier point confirmé et la destination.

- Effet de démo : le passager part d’un mauvais pont ; le guidage et l’information équipage se corrigent.
- Intérêt : prévoir la sortie d’erreur, notamment pour un passager stressé.
- Difficulté : faible à moyenne.
- Limite : afficher « dernier point confirmé » et son heure, sans prétendre suivre une position en continu.
- Prochaine réflexion : choisir comment obtenir le point de départ sans demander au passager perdu de connaître lui-même son pont ou son couloir. Voir les options de localisation à bord ci-dessus.

### 4. Demander de l’aide sans devoir parler — axe accessibilité à explorer

Le passager choisit un besoin concret : ouverture, trajet sans escalier, accompagnement vers la cabine. Une fiche claire, éventuellement traduite, apparaît côté équipage. La réponse peut être textuelle et visuelle.

- Effet de démo : deux personnes utilisant des langues différentes comprennent immédiatement la demande et sa réponse.
- Intérêt : utile en cas de difficulté auditive, de langue ou de situation bruyante.
- Difficulté : faible à moyenne avec des messages prédéfinis traduits et relus.
- Limite : demander uniquement les informations nécessaires au service ; ne pas présenter cette aide comme un canal d’urgence.
- Orientation précisée : couvrir aussi le guidage et les réponses pour les personnes aveugles, malvoyantes, sourdes, malentendantes ou ayant des difficultés à parler ; une traduction seule ne répond pas à cet objectif.

### 5. Deux départs, un rendez-vous

Des proches entrent par des accès différents. Chacun indique ou scanne son point de départ, et reçoit un trajet vers le même lieu choisi : cabine ou point de rendez-vous accessible.

- Effet de démo : deux itinéraires de couleurs distinctes convergent sur le plan.
- Intérêt : se retrouver sans descriptions de couloirs par téléphone.
- Difficulté : moyenne si les positions restent des points déclarés ; plus élevée avec du suivi continu.
- Limite : partage volontaire et contrôle de sa durée ; le rendez-vous doit être accessible à tous les participants.

### 6. Un itinéraire qui réagit à un obstacle — retenu

L’équipage déclare un ascenseur indisponible ou un passage fermé. Les trajets concernés sont recalculés. Si aucun chemin compatible n’existe, l’application propose une demande d’assistance.

- Effet de démo : une indisponibilité déclarée côté équipage modifie le parcours du passager.
- Intérêt : démontrer une accessibilité qui tient compte de la situation réelle.
- Difficulté : moyenne à élevée.
- Démo : l’incident et les états des équipements peuvent être inventés. Le recalcul doit fonctionner réellement sur le plan fictif. Pour une exploitation réelle, les états opérationnels devront être fiables.

### 7. Un guidage par repères visuels réels

Les étapes du trajet peuvent afficher une photo du lieu ou de l’intersection attendue, avec le repère à chercher et une instruction courte : sortie d’ascenseur, panneau de pont, entrée de couloir.

- Effet de démo : le plan passe à une fiche « voici ce que vous devez reconnaître ».
- Intérêt : aider les personnes qui ont du mal à interpréter une carte.
- Difficulté : faible à moyenne si les photos et plans sont disponibles.
- Limite : utiliser des repères réellement présents et à jour ; les photos complètent des instructions accessibles.

### 8. Vérifier la configuration de la cabine pour son groupe

Avant la réservation, montrer la disposition des couchages et vérifier les besoins déclarés : nombre de places, disponibilité d’un couchage bas, possibilité d’installer un lit bébé ou espace adapté. Un jeu de cabines fictives détaillées permet de démontrer ce comportement sans attendre les données de l’entreprise.

- Effet de démo : une cabine apparemment compatible en capacité est écartée, avec une raison concrète liée aux couchages ou équipements.
- Intérêt : éviter une mauvaise surprise que le simple nombre de passagers ne détecte pas.
- Difficulté : moyenne sur un jeu de données fictif maîtrisé.
- Orientation acceptée : inventer des dispositions et équipements cohérents pour le bateau de démonstration. La dépendance aux données réelles concerne le déploiement, pas l’exploration du concept.
- Limite : identifier ces données comme fictives et ne pas attribuer leurs équipements à une vraie cabine Corsica Ferries.

## Sélection provisoire conseillée

Fonctionnalités retenues à ce stade :

1. Voyager ensemble, avec une proximité calculée selon le trajet réel.
2. L’arrivée coordonnée avec l’équipage, avec regroupement des ouvertures par zone.
3. Le recalcul du trajet après un obstacle ou un équipement indisponible.

Pour conserver deux grandes promesses dans la présentation, regrouper éventuellement les points 2 et 3 sous un même parcours de guidage adaptatif et d’assistance à l’arrivée. C’est une proposition de présentation, pas un retrait de la fonctionnalité d’obstacle.

À approfondir : l’accessibilité de bout en bout, le moyen de localisation et la configuration des cabines sur données fictives. L’aperçu du trajet avant réservation reste une possibilité non confirmée.

## Scénario de présentation possible

Deux familles souhaitent voyager proches. Elles comparent des ensembles de cabines sur le plan, voient les prix et les trajets, puis valident leur choix. À bord, une famille suit un parcours avec ascenseur. L’équipage signale la fermeture d’un passage ; le trajet se recalcule en conservant la contrainte sans escalier. Son arrivée rejoint ensuite la liste de l’équipage. Le steward démarre une tournée regroupant plusieurs portes et les passagers voient que leur demande est prise en charge. Des informations textuelles, visuelles ou audio sont proposées selon les besoins du passager.

Montrer côte à côte une interface passager et une interface équipage. Distinguer explicitement les données simulées des intégrations réelles. Un mode avion démontre uniquement les éléments réellement préchargés ; il ne démontre pas la livraison de messages à distance.

## Questions à poser au lancement

- Réserver signifie-t-il choisir une catégorie ou une cabine précise ?
- Quels navires sont concernés et les plans seront-ils fournis ?
- Quelles données de prix, disponibilité, équipements et circulation seront accessibles ?
- Existe-t-il une API ou faut-il construire une démonstration autonome ?
- Comment les cabines s’ouvrent-elles sur le navire cible ?
- Comment l’équipage organise-t-il actuellement les ouvertures et l’assistance ?
- Quels sont les problèmes les plus fréquents côté passagers et côté équipage ?
- Quel réseau est disponible à bord et à quelles conditions ?
- Quelle est la durée de développement et quels sont les critères du jury ?

## Sources consultées pendant la discussion

Ces pages décrivent des fonctions existantes, pas la validation de nos idées. Les différences entre ouverture par steward et ouverture depuis l’application doivent être éclaircies avec les organisateurs.

- [Check-in Corsica Ferries : choix de l’emplacement, numéro de cabine et pont](https://www.corsica-ferries.fr/checkin.html)
- [FAQ à bord : ouverture par un steward après vérification de la carte d’embarquement](https://www.corsica-ferries.fr/faq/bateau-corse.html)
- [Présentation officielle de l’application : iOS, Android et repérage par QR codes](https://www.corsica-ferries.fr/voyage/iphone-corsica-ferries.html)
- [Application iOS : historique mentionnant le plan, le mode hors ligne et l’ouverture depuis l’application](https://apps.apple.com/fr/app/corsica-ferries/id1072157006)
- [Bluetooth SIG : principes des solutions de localisation et distinction entre proximité et positionnement de précision](https://www.bluetooth.com/blog/answered-five-key-questions-about-bluetooth-location-services/)
- [ESA : limites de la disponibilité des signaux satellites à l’intérieur et intérêt du positionnement intérieur](https://www.esa.int/Applications/Satellite_navigation/Navigation_Applications/Indoor_positioning)

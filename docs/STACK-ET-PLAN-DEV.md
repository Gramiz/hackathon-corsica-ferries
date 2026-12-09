# Stack mobile, distribution et plan de développement

État : choix préparés le 6 décembre 2026 ; socle applicatif initialisé le 7 décembre dans `apps/mobile`, `apps/api` et `packages/shared`. Voir le README pour le lancement et les limites actuelles ; le reste de ce document conserve le plan et les objectifs de distribution.

## Contraintes confirmées

- Deux jours de développement pendant le hackathon et cinq minutes de présentation.
- Préparer et commencer le développement avant mercredi soir, en gardant le projet adaptable au brief détaillé.
- Une application installable sur iOS et Android.
- L’équipe connaît React/TypeScript et Swift/SwiftUI ; Flutter est écarté à la demande de l’utilisateur.
- Utiliser la vraie barre d’onglets native en bas sur iOS. C’est cette barre que l’utilisateur désigne par « navbar Apple ».
- Un compte Apple Developer est disponible ; l’utilisateur souhaite anticiper les builds TestFlight.
- Une identité visuelle cohérente avec Corsica Ferries et une UX accessible.
- Supabase est explicitement écarté par l’utilisateur. Le démarrage du socle Fastify/PostgreSQL/WebSocket a été autorisé.

## Recommandation principale

React Native avec Expo et TypeScript, Expo Router NativeTabs et un plan interactif en SVG. Après le refus de Supabase, proposition de backend : une API Node.js/TypeScript avec Fastify, une base PostgreSQL et des WebSocket pour partager les changements entre appareils.

La recommandation repose sur les compétences React de l’équipe, le partage du code iOS/Android, la possibilité de conserver une vraie navigation système et les outils de compilation/distribution disponibles. Elle ne constitue pas un benchmark mesuré de vitesse entre frameworks.

Voir [l’organisation proposée des dossiers](ORGANISATION-PROJET.md) : un dépôt avec `apps/mobile`, `apps/api` et `packages/shared`, géré par les workspaces npm.

| Besoin | Choix proposé | Utilité pour ce projet |
| --- | --- | --- |
| App iOS et Android | React Native + Expo + TypeScript | Partager les écrans et la logique métier |
| Barre d’onglets | Expo Router NativeTabs | Utiliser la barre système de chaque plateforme |
| Navigation entre écrans | Expo Router Stack | Titres, retour et transitions natifs |
| Plan du navire | react-native-svg | Cabines sélectionnables, couleurs, prix et trajet superposés |
| Zoom et déplacement du plan | Gesture Handler et Reanimated, versions compatibles avec le SDK | Manipuler le plan sans reconstruire un moteur graphique |
| Scan de repères | expo-camera | Lire des QR codes correspondant à des points connus |
| Instructions audio et retours tactiles | expo-speech et expo-haptics | Compléter l’affichage selon les préférences |
| Stockage local | Plan et données de référence embarqués ; persistance locale Expo/React Native pour billet et préférences | Garder les informations essentielles accessibles sans réseau |
| API métier | Node.js + TypeScript + Fastify, proposé | Gérer les réservations, groupes, sessions et permissions |
| Données persistantes | PostgreSQL, proposé | Conserver cabines, réservations, incidents et demandes équipage |
| Événements entre appareils | WebSocket via @fastify/websocket, proposé | Signaler les changements aux applications connectées |
| Compilation et distribution | Builds locaux et EAS Build selon les besoins | Développer rapidement et produire des binaires installables |

Éviter d’ajouter une bibliothèque pour chaque détail : commencer avec les composants React Native et un petit ensemble de composants partagés.

## Comparaison utile à la décision

| Option | Évaluation pour cette équipe et ce délai |
| --- | --- |
| React Native + Expo | Recommandé : compétences React existantes, code partagé et onglets natifs possibles |
| React Native sans Expo | Même base mobile, avec davantage de configuration native à gérer soi-même ; pas de besoin identifié qui justifie ce surcroît au démarrage |
| SwiftUI + application Android séparée | Deux interfaces et deux intégrations à développer et maintenir ; Swift reste utile si un besoin iOS spécifique apparaît |
| Flutter | Écarté par préférence de l’utilisateur ; ses widgets Cupertino sont des implémentations Flutter du style iOS, pas les contrôles UIKit eux-mêmes |

## Barre d’onglets Apple : point vérifié

La documentation Expo Router indique explicitement que NativeTabs utilise la barre système native, avec des rendus adaptés à iOS et Android.

- Dans la documentation consultée, le chemin stable `expo-router/native-tabs` est disponible à partir du SDK 58.
- Pour les SDK 54 à 57, la documentation donne le chemin `expo-router/unstable-native-tabs`.
- L’apparence exacte dépend de la version d’iOS et du SDK de compilation ; ne pas promettre Liquid Glass sur tous les iPhone.
- Verrouiller le SDK et les dépendances au lancement du développement, après vérification sur un iPhone et un Android réels.
- Garder les onglets stables et éviter une barre entièrement personnalisée qui remplacerait le contrôle système demandé.

Proposition de trois destinations, à confirmer pendant la conception : **Mon voyage**, **Le bateau**, **Mon groupe**. L’assistance reste directement accessible depuis le voyage et le guidage. Le billet reste accessible depuis Mon voyage.

## Développement et distribution : distinguer les usages

### Pendant le développement

- Installer tôt une development build sur les appareils de l’équipe.
- Les changements JavaScript/TypeScript peuvent ensuite être rechargés rapidement pendant le développement.
- Une bibliothèque native supplémentaire ou une modification de configuration native peut exiger une nouvelle compilation.
- Expo Go peut aider pour un essai initial, mais une development build est la base proposée, notamment si un module Bluetooth natif est testé.
- Les builds locaux utilisent les outils natifs : Xcode pour iOS, Android Studio/SDK pour Android. EAS est une alternative cloud, avec des délais variables.

### iOS : appareils de l’équipe et de démonstration

- Installation locale via Xcode ou distribution ad hoc sur des appareils enregistrés, selon le workflow retenu.
- La distribution ad hoc exige les UDID des appareils et un profil qui les inclut. Elle ne passe pas par la Beta App Review de TestFlight.
- Enregistrer les appareils tôt : certains comptes Apple récents ou renouvelés peuvent subir un délai de traitement des nouveaux appareils.
- Préparer une build de démonstration autonome avec le JavaScript embarqué ; elle doit démarrer sans serveur Metro ni ordinateur de développement.

### iOS : TestFlight

- **Testeurs internes** : membres App Store Connect éligibles de l’équipe, jusqu’à 100. Cette voie ne nécessite pas la Beta App Review externe, mais le build doit être traité et prêt pour le test.
- **Testeurs externes** : le premier build soumis exige une revue. Les builds suivants peuvent encore nécessiter une revue ; ne pas promettre de délai garanti.
- Envoyer une première version minimale réellement utilisable tôt, avec les informations de test et les accès nécessaires au scénario.
- Le simple téléversement d’un build ne lance pas forcément une revue externe : terminer l’affectation au groupe et la soumission correspondante.
- Utiliser TestFlight pour la diffusion souhaitée, et conserver une installation déjà testée sur les téléphones de présentation.
- Ne pas ajouter le jury comme utilisateur privilégié App Store Connect pour contourner la distribution externe.

### Android

- Produire tôt un APK signé installable directement sur les appareils de test.
- Pour cette installation directe, le Play Store n’est pas nécessaire.
- Un AAB n’est pas le fichier à distribuer directement pour la démonstration.
- Vérifier l’installation et le démarrage de la build autonome sur un vrai Android.

## Plan du bateau et données

- Candidat de référence : Mega Regina, dont le plan public représente les cabines individuellement. Voir [les sources des plans](plans/SOURCES.md).
- Un PDF reste une référence : il faut identifier les cabines interactives et construire les liaisons de circulation pour calculer des trajets.
- Pour le premier parcours, privilégier une zone de cabines bien relevée et les ponts/connexions nécessaires au scénario, puis élargir si le temps le permet.
- Séparer les données du navire des écrans afin de pouvoir les remplacer si le brief impose un autre bateau.
- Prix, disponibilités, voyageurs, configurations de couchages et incidents peuvent être fictifs et cohérents.
- Le calcul de proximité entre cabines et le recalcul d’itinéraire utilisent les chemins praticables, pas uniquement la distance visuelle sur le plan.
- Conserver les contraintes d’accès lors du recalcul ; afficher la nécessité d’une assistance si aucune route compatible n’existe.

## Synchronisation passager et équipage

- Une seule application peut proposer deux parcours selon le rôle de démonstration ; cela évite de maintenir deux applications distinctes.
- Les demandes d’ouverture sont affectées à la zone et regroupées côté équipage, sans acceptation individuelle obligatoire.
- Une cabine ne doit avoir qu’une demande d’ouverture active.
- Un incident modifie les passages utilisables et déclenche un recalcul sur les appareils concernés.
- Supabase est écarté. Le backend local utilise Fastify en TypeScript, PostgreSQL et @fastify/websocket. Aucun déploiement distant n’a été effectué.
- Prévoir des sessions de démonstration et des permissions passager/équipage vérifiées par l’API ; les accès directs à la base restent côté serveur.
- Les changements de réservation sont validés dans une transaction côté serveur pour éviter d’attribuer la même cabine à deux groupes. Les événements WebSocket sont envoyés après validation ; ils ne remplacent pas cette validation.
- Après une reconnexion, recharger l’état courant depuis l’API pour retrouver les incidents et demandes manqués.
- Les WebSocket couvrent les échanges avec une app connectée ; des notifications système en arrière-plan nécessiteraient une intégration push distincte.
- L’hébergement du backend reste à choisir selon l’infrastructure disponible. Pour la démo, prévoir une API joignable par les deux téléphones ; une adresse localhost sur le téléphone ne désigne pas le serveur du développeur.
- Un plan stocké localement reste lisible hors ligne. Une réservation, un incident récent ou un message équipage n’est confirmé qu’après communication effective avec le service.

## Localisation : périmètre proposé pour tenir le délai

- Démontrer un point de localisation réel par QR code, puis les trajets et le recalcul à partir de ce point.
- Prévoir des déplacements simulés et explicitement identifiés pour dérouler le scénario complet.
- Traiter le Bluetooth comme une expérimentation isolée : vérifier le matériel, les téléphones et la précision avant de l’intégrer au parcours principal.
- Une balise Bluetooth ne résout pas automatiquement l’identification du pont et de la porte.
- Garder une alternative accessible au scan visuel, notamment pour les personnes aveugles ou malvoyantes.

Cette proposition conserve l’ambition du produit ; elle distingue ce qu’on peut démontrer réellement en deux jours des validations nécessaires à bord.

## Identité visuelle : observations et direction proposée

Le site officiel a été consulté et observé dans le navigateur le 6 décembre 2026. Une [capture de référence](references/corsica-ferries-accueil-2026-12-06.png) est conservée dans le projet.

- Le bouton principal « Rechercher » utilise un jaune `#FFED00` et un texte bleu `#252B6A` dans le style calculé observé.
- Le site utilise Montserrat dans les éléments examinés.
- Ces observations sont des références publiques, pas une charte graphique officielle complète.

Direction proposée pour l’application :

- Reprendre le jaune et le bleu comme couleurs d’identité, sur des surfaces claires et lisibles.
- Utiliser le jaune pour les actions principales et la sélection ; employer le bleu pour les titres et les éléments structurants.
- Garder les contrôles système iOS/Android, avec les polices système pour l’interface et une éventuelle touche Montserrat limitée à des titres de marque.
- Préserver une barre d’onglets système lisible, plutôt que lui appliquer un fond jaune partout.
- Afficher une fiche de cabine avec prix total et action claire, tout en conservant le contexte du plan.
- Donner aux cabines des états distincts : disponible, indisponible, sélectionnée, appartenant au groupe. Ajouter des signes et libellés, pas uniquement des couleurs.
- Prévoir une alternative en liste et des instructions textuelles à la carte.
- Respecter les grandes tailles de texte, les lecteurs d’écran, les préférences de réduction des animations et les informations visuelles en complément du son.

La composition des écrans et la maquette restent à concevoir avant les détails d’implémentation visuelle.

## Ordre de travail proposé

### État de préparation vérifié le 6 décembre 2026

- Lors de la vérification préalable, le dépôt ne contenait que la documentation. Le socle mobile, API et partagé a depuis été initialisé.
- Node.js `24.8.0` et npm `11.6.0` sont disponibles.
- Xcode `27.0` est disponible ; des simulateurs iOS 26.1 et 27.0 sont configurés. Leur démarrage n’a pas été testé pendant cette vérification.
- Android Studio, le SDK Android, ADB et l’émulateur existent aux emplacements usuels. Un appareil virtuel `Medium_Phone_API_36.1` est déclaré ; son démarrage n’a pas été testé.
- ADB et l’émulateur ne sont pas trouvés dans le PATH du shell utilisé. Leurs exécutables existent dans `/Users/mathieu/Library/Android/sdk` ; prévoir les variables de chemin appropriées dans le workflow de développement.
- Java 21 est présent et le moteur Docker répond, version `29.9.3`.
- La compilation effective et la compatibilité des dépendances restent à vérifier une fois le socle créé.

### Ce qui reste à faire pour démarrer

1. Poser les premières maquettes : choix de cabines, guidage et interface équipage, avec la marque Corsica Ferries et les contrôles natifs demandés.
2. Initialiser l’application Expo et l’API TypeScript, puis faire tourner PostgreSQL localement.
3. Transformer une zone du plan réel et ses connexions vers un autre pont en données interactives, avec un jeu de données de démonstration.
4. Tester tôt le parcours sur les deux plateformes et produire les premiers binaires installables.

L’hébergement public, le nom définitif de l’app et les identifiants de distribution pourront être fixés avant la diffusion ; ils ne bloquent pas les premières étapes locales. Les appareils physiques, leurs versions système et les accès de signature Apple devront être disponibles pour valider l’installation réelle.

### Avant mercredi soir

1. Confirmer le scénario, la composition de l’équipe et les appareils iOS/Android utilisés.
2. Créer le socle Expo et vérifier immédiatement les onglets natifs sur les deux plateformes.
3. Obtenir une première build installée sur chaque téléphone ; préparer la voie TestFlight externe si elle est souhaitée.
4. Fixer la direction visuelle et quelques composants partagés.
5. Préparer les données du navire et une première carte de cabines sélectionnables.

### Jour 1 du hackathon

- Adapter le périmètre au brief reçu.
- Finir le parcours de réservation de groupe et le billet de démonstration.
- Mettre en place les données partagées et les premières interactions entre les deux téléphones.
- Démontrer le guidage et un incident qui change réellement le trajet.

### Jour 2 du hackathon

- Finir la liste des demandes équipage et les statuts côté passager.
- Vérifier l’accessibilité des actions principales et les variantes sans escalier.
- Corriger les écarts iOS/Android et les erreurs réseau visibles.
- Produire et installer les builds autonomes de présentation.
- Répéter la démo, prévoir sa remise à zéro et conserver une courte capture vidéo de secours.
- Stabiliser le scénario avant les dernières heures ; garder du temps pour les builds et les répétitions.

L’ordre est plus important que les horaires : ne pas attendre la fin pour vérifier la distribution ou la synchronisation entre téléphones.

## Présentation : cinq minutes

| Temps | Contenu |
| --- | --- |
| 0:00–0:30 | Problème concret : choisir des cabines proches et les rejoindre sans difficulté |
| 0:30–1:45 | Carte interactive, proposition pour un groupe, réservation et billet |
| 1:45–3:15 | Guidage adapté ; incident déclenché côté équipage et trajet recalculé |
| 3:15–4:00 | Arrivée signalée automatiquement et demandes regroupées côté steward |
| 4:00–4:30 | Une preuve d’accessibilité intégrée au même parcours |
| 4:30–5:00 | Bénéfices pour le passager et l’équipage ; préciser ce qui est fonctionnel et simulé |

Les deux promesses restent « réserver ensemble » et « rejoindre sa cabine avec un guidage et une assistance adaptés ». Les détails techniques sont réservés aux questions du jury.

## Vérifications prioritaires quand le socle existera

- Barre d’onglets système iOS présente sur un vrai iPhone ; navigation et retour corrects sur Android.
- Réservation cohérente en cas de deux choix concurrents de la même cabine.
- Chemin recalculé après fermeture d’un passage ; aucune utilisation d’escaliers si le profil les exclut.
- État « assistance nécessaire » si aucun trajet compatible n’existe.
- Une seule demande d’ouverture par cabine, visible sur l’autre téléphone.
- Billet et plan accessibles après fermeture puis réouverture de l’app sans réseau.
- Builds de démo lançables sans Metro, avec autorisations caméra et autres fonctionnalités effectivement testées.

## Documentation consultée

- [Expo Router NativeTabs](https://docs.expo.dev/router/advanced/native-tabs/)
- [Expo Router Stack](https://docs.expo.dev/router/advanced/stack/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Distribution interne : APK Android et ad hoc iOS](https://docs.expo.dev/build/internal-distribution/)
- [Builds locaux](https://docs.expo.dev/build-reference/local-builds/)
- [react-native-svg dans Expo](https://docs.expo.dev/versions/latest/sdk/svg/)
- [Fastify : documentation](https://fastify.dev/docs/latest/)
- [Fastify : intégration WebSocket officielle](https://github.com/fastify/fastify-websocket)
- [Apple : TestFlight](https://developer.apple.com/testflight/)
- [Apple : testeurs internes](https://developer.apple.com/help/app-store-connect/test-a-beta-version/add-internal-testers/)
- [Apple : testeurs externes et revue](https://developer.apple.com/help/app-store-connect/test-a-beta-version/invite-external-testers/)
- [Flutter : rendu des widgets et contrôles des plateformes](https://docs.flutter.dev/resources/faq)
- [Référence visuelle : site Corsica Ferries](https://www.corsica-ferries.fr/)

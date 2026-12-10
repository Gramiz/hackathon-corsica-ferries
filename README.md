# hackathon-corsica-ferries

Module web responsive pour choisir les numéros de cabines d’une réservation existante et se repérer à bord. Le code commun reste aussi utilisable par les applications iOS et Android.

**Livrable principal : le web**, confirmé le 9 décembre 2026 à partir du sujet officiel. Bateau 3D, choix de cabines proches et retour de sélection vers une réservation de démonstration sont disponibles. Voir [l’état web et les prochaines étapes](docs/ETAT-WEB.md). Les anciens états mobile restent dans [l’historique 3D](docs/ETAT-RESERVATION-3D.md) et [l’historique du socle](docs/ETAT-PREMIER-JET.md).

Le parcours web suit un **thème de jour inspiré de corsica-ferries.fr** (jaune, bleu marine, Montserrat) : accueil « Mon voyage » avec la carte d’embarquement, choix des cabines en 3D ou en plan, puis retour à l’accueil avec la confirmation. Voir [le parcours](#parcours-du-livrable-web). Le [design](DESIGN.md) et la [revue visuelle](design-qa.md) décrivent l’ancienne direction de nuit, conservée pour l’app native.

## Commandes pour développer

**Toutes les commandes se lancent à la racine du dépôt**, dans le dossier contenant ce README et le `package.json` principal. Ouvrir Docker Desktop avant de démarrer la base de données.

Prérequis : Node.js 22 ou supérieur, npm et Docker. Pour compiler l’app : Xcode sur Mac pour iOS ; Android Studio, le SDK Android et Java 21 pour Android.

### Première installation — une fois par poste

Installer les dépendances et créer la configuration locale de l’API. Si `apps/api/.env` existe déjà, conserver ce fichier.

```sh
npm ci
cp apps/api/.env.example apps/api/.env
```

Sur PowerShell, remplacer `cp` par `Copy-Item`. Les fichiers `.env` sont propres à chaque poste et ne sont pas versionnés.

Créer ensuite les tables et ajouter les données de démonstration :

```sh
npm run db:up
npm run db:migrate
npm run db:seed
```

`db:migrate` se relance quand le schéma évolue ; `db:seed` ajoute les données manquantes sans effacer les réservations. Pour un téléphone physique, configurer aussi l’adresse de l’API dans `apps/mobile/.env` comme expliqué plus bas.

### À chaque session de développement

**Terminal 1 — démarrer PostgreSQL, puis l’API :**

```sh
npm run db:up
npm run dev:api
```

Laisser ce terminal ouvert. PostgreSQL tourne en arrière-plan ; l’API écoute sur le port **3001** et redémarre automatiquement lorsque son code est modifié.

**Terminal 2 — démarrer l’application web :**

```sh
npm run dev:web
```

Ouvrir **http://localhost:8081** dans le navigateur. Aucune compilation Xcode, aucun émulateur et aucune installation d’application ne sont nécessaires pour ce parcours. Les changements React/TypeScript se mettent à jour pendant le développement.

L’accueil ouvre désormais un dossier de check-in : **Famille · 2 cabines**, **Duo · 1 cabine** ou **Accès adapté · 1 cabine** → **Choisir sur le bateau**. Le nombre de cabines est fourni par l’API et ne peut pas être modifié dans ce parcours. La page `/integration-host.html` démontre le retour des numéros à un hôte indépendant. Voir le [contrat d’intégration](docs/INTEGRATION.md) et la [conformité au sujet](docs/CONFORMITE-DU-SUJET.md). Aucun outil officiel n’est connecté.

**Exporter la version web :**

```sh
npm run build:web
```

Le résultat est dans `apps/mobile/dist/`. Pour un hébergement, servir ce dossier et renvoyer les routes telles que `/cabins` vers `index.html` (application monopage). L’API et PostgreSQL restent des services séparés. Rien n’est publié automatiquement par cette commande.

**Variante — développer les applications natives :**

```sh
npm run dev:mobile
```

Metro sert le code de l’app sur le port **8081**. Ouvrir l’app de développement déjà installée sur le simulateur, l’émulateur ou le téléphone et la connecter à ce serveur. Depuis le terminal interactif Metro, `i` ouvre iOS et `a` ouvre Android si l’app est déjà installée. Garder un seul serveur Metro sur ce port ; le serveur web peut aussi servir le code natif.

**Terminal 3 — compiler et installer l’app si nécessaire :**

| Destination | Commande / action |
| --- | --- |
| Simulateur iOS sur Mac | `npm run ios` |
| Émulateur Android ou téléphone Android connecté | `npm run android` |
| iPhone physique | Ouvrir le workspace Xcode, sélectionner l’iPhone, puis `⌘R` — procédure ci-dessous |

Cette compilation est nécessaire à la première installation, puis lors de changements natifs. Si Metro tourne déjà, utiliser le serveur existant ; garder une seule instance sur le port 8081.

### Quand faut-il relancer ?

| Modification | Action |
| --- | --- |
| Écrans, styles, logique React/TypeScript | Sauvegarder : Fast Refresh actualise l’app automatiquement tant que Metro tourne |
| Code de l’API | Sauvegarder : le serveur redémarre automatiquement |
| `apps/mobile/.env` | Recharger complètement l’app via le menu développeur → **Reload** ; redémarrer Metro si la valeur reste ancienne |
| `apps/api/.env` | Arrêter l’API avec `Ctrl+C`, puis relancer `npm run dev:api` |
| Ajout/modification d’un module natif ou configuration native iOS/Android | Recompiler et réinstaller l’app |

Fast Refresh fonctionne sur les simulateurs et les téléphones physiques connectés à Metro.

Après un déplacement de fichiers, si Metro affiche `Got unexpected undefined` au chargement d’un écran, arrêter le serveur avec `Ctrl+C`, puis lancer depuis la racine :

```sh
npm run dev:mobile:clear
```

Faire ensuite **Reload** dans le menu développeur de l’app. Cette commande reconstruit le cache Metro ; aucune nouvelle compilation Xcode/Android n’est nécessaire pour ce problème JavaScript.

### Arrêter le développement

Faire `Ctrl+C` dans les terminaux de l’API et de Metro. Pour arrêter aussi PostgreSQL en conservant ses données :

```sh
docker compose stop db
```

Au prochain démarrage, relancer `npm run db:up`, puis l’API et Metro.

### Ouvrir le projet dans Xcode

Après génération du projet iOS et installation des Pods, ouvrir le **workspace** depuis la racine du dépôt :

```sh
open apps/mobile/ios/CorsicaCabines.xcworkspace
```

Le workspace doit afficher les projets `CorsicaCabines` et `Pods` dans le navigateur Xcode. Sélectionner le schéma `CorsicaCabines`, son iPhone comme destination, puis lancer avec `⌘R`. La signature se règle dans `Signing & Capabilities` du projet de l’app.

Ouvrir directement `CorsicaCabines.xcodeproj` laisse les dépendances CocoaPods hors du projet ouvert et peut provoquer une cascade d’erreurs `EXConstants.modulemap not found`, puis `Unable to resolve module dependency: Expo` et `React`. Revenir au fichier `.xcworkspace` avant de relancer la compilation.

Le script `postinstall` applique un contournement ciblé pour `expo-dev-launcher` 58.1.0 : il conserve la disposition par défaut de sa barre de développement, car cette version référence une API du SDK iOS 27.1 absente de Xcode 27.0. Ce contournement concerne le lanceur Expo, pas l’interface de l’app. Il est dans `scripts/patch-expo-launcher.mjs` et devra être retiré après correction amont.

### Connexion depuis un téléphone

Pour **le site web**, ouvrir `http://ADRESSE_IP_DU_MAC:8081` dans le navigateur du téléphone. Dans `apps/api/.env`, ajouter cette origine à `CORS_ORIGINS`, par exemple :

```dotenv
CORS_ORIGINS=http://localhost:8081,http://127.0.0.1:8081,http://192.168.1.18:8081
```

Configurer aussi `EXPO_PUBLIC_API_URL` ci-dessous avec la même IP et le port `3001`, puis redémarrer l’API et Metro. Pour un hébergement HTTPS, utiliser également une API HTTPS et autoriser l’origine exacte du site dans `CORS_ORIGINS`.

Le téléphone et le poste de développement doivent être sur le même réseau Wi-Fi. L’API écoute sur le port **3001**. Sur un téléphone, `localhost` désigne le téléphone lui-même : utiliser l’adresse réseau de l’ordinateur.

Si `apps/mobile/.env` n’existe pas encore :

```sh
cp apps/mobile/.env.example apps/mobile/.env
```

Adapter ensuite `EXPO_PUBLIC_API_URL` dans ce fichier à la destination utilisée :

- Simulateur iOS : `http://localhost:3001`.
- Émulateur Android : `http://10.0.2.2:3001`.
- Téléphone physique : l’adresse LAN du développeur, par exemple `http://192.168.1.18:3001`, sur le même réseau ; ou l’URL HTTPS d’une API partagée.

Par exemple, pour un Mac dont l’adresse Wi-Fi est `192.168.1.18` :

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.18:3001
```

Cette adresse varie selon le poste et le réseau. Sur Mac, la retrouver dans Réglages Système → Wi-Fi → Détails → TCP/IP. Sans variable explicite, l’app tente d’utiliser l’adresse du serveur Metro sur le port 3001.

Après modification, recharger complètement l’app depuis le menu développeur → **Reload**. Autoriser l’accès au réseau local sur l’iPhone si iOS le demande. Ne placer aucun secret dans une variable `EXPO_PUBLIC_*`. En cas de filtrage réseau, utiliser une API HTTPS accessible aux appareils. L’API distante n’est pas encore déployée.

### Si l’app ne trouve pas l’API

1. Vérifier que Docker Desktop est ouvert et lancer `npm run db:up`.
2. Vérifier que `npm run dev:api` tourne dans son terminal.
3. Depuis le Mac, ouvrir `http://localhost:3001/health`. Une réponse contenant `"status":"ok"` confirme que l’API accède à PostgreSQL.
4. Depuis Safari sur l’iPhone, ouvrir `http://ADRESSE_IP_DU_MAC:3001/health`, en remplaçant l’adresse. Si cela échoue, vérifier le Wi-Fi et le pare-feu du poste.
5. Si Safari reçoit bien `"status":"ok"`, vérifier l’adresse dans `apps/mobile/.env`, l’autorisation Réseau local de l’app dans les réglages iOS, puis recharger l’app.

Une réponse HTTP 500 sur `/health` indique un problème côté API ou base de données : consulter le terminal de l’API et vérifier que PostgreSQL est démarré.

### Si les cabines affichent une erreur `process.emitWarning`

Le fichier `apps/mobile/metro.config.js` dirige Three.js vers son entrée ES module sur iOS et Android. Il évite l’entrée CommonJS de Three.js r187 qui appelle une fonction Node.js absente sur téléphone. Après une modification de cette configuration, arrêter Metro avec `Ctrl+C`, puis le relancer depuis la racine :

```sh
npm run start --workspace @corsica/mobile -- --clear
```

Recharger ensuite complètement l’app avec **Reload**. Ce changement de configuration JavaScript ne nécessite pas à lui seul de recompiler le binaire natif.

Le SDK Android doit être accessible via `ANDROID_HOME` et ses dossiers `platform-tools` et `emulator` dans le PATH. Sur macOS, son emplacement habituel est `$HOME/Library/Android/sdk`. Utiliser l’emplacement réel sur chaque poste.

## Parcours du livrable web

Le passager est déjà connecté (session de démonstration). Thème de jour inspiré de corsica-ferries.fr : fond `#F4F5F9`, cartes blanches, jaune `#FFED00`, bleu marine `#252B6A`, Montserrat.

1. **Accueil « Mon voyage » (`/`)** : carte d’embarquement du billet (traversée, horaires, voyageurs, véhicule, heure d’embarquement), carte « Cabines » (à choisir, choisies, ou en attente du capitaine) et bloc « Voyager ensemble ».
2. **Choix des cabines (`/cabins`)** : navire en 3D ou plan 2D (bascule animée), rail des ponts (ou clic sur un pont dans la 3D : les ponts supérieurs s’envolent et s’estompent, les inférieurs deviennent translucides), filtres PMR et Vue mer, légende toujours visible, compteur « x / N », bouton VALIDER actif seulement au nombre exact. Sur téléphone : navire plein écran, rail compact en haut, fiche repliable en bas.
3. **Validation** : l’API enregistre les cabines sur le billet, puis retour à l’accueil avec « Vos cabines ont bien été enregistrées » et le titre « Tout est prêt pour votre traversée ».
4. **Me guider (`/guidance`)** : le passager se situe en scannant le QR code d’un palier (ou en touchant un repère sur le plan), puis suit son trajet pont par pont en 3D ou en plan 2D jusqu’à sa cabine, sa voiture ou un service. Voir « Guidage à bord » ci-dessous.
5. **Mon véhicule** : sur l’accueil (billet avec véhicule), « Scanner ma place » enregistre la place du garage ; la carte montre ensuite garage, file, place, un mini-plan et « Me guider jusqu’à mon véhicule ».
6. **Intégration** : `/integration-host.html` ouvre le module `/embed` dans une iframe ; le même point d’entrée prépare l’affichage en WebView.

### Couleurs des cabines

| État | Rendu |
| --- | --- |
| Libre | blanc, bord gris |
| Votre choix | jaune, contour marine, coche |
| Adaptée PMR | bleu `#0A74DA`, pictogramme |
| Réservée | gris, croix |
| Vos proches / groupe | violet `#7B4DD8`, initiales |
| Voisine proposée | violet clair qui pulse (fixe si « réduire les animations ») |

### Voyager ensemble

- **Lier un billet** (sans groupe) : sur l’écran des cabines, saisir la référence d’un proche (ex. `DEMO-JULIE-001`). Ses cabines s’affichent en violet ; « Me proposer les cabines voisines » sélectionne automatiquement les plus proches (même rangée d’abord, puis en face du couloir). Les autres voisines libres pulsent.
- **Groupe par code** : depuis l’accueil, « Créer un groupe » donne un code `MER-1234` à partager (jusqu’à 4 billets de la même traversée). Les proches le saisissent dans « Rejoindre » (`mer 1234` ou `1234` sont acceptés).
- **Le capitaine (celui qui invite) choisit toutes les cabines** : quota cumulé des billets du groupe. À la validation, la **répartition est automatique** : cabine PMR d’abord au billet PMR, puis le capitaine, puis les invités par ordre d’arrivée, en gardant les cabines proches ensemble. Les invités voient le plan en lecture seule et leurs cabines « choisies par … » sur leur accueil. Un invité qui avait déjà choisi ses cabines avant de rejoindre les garde.

### Guidage à bord

- **Se situer** : bouton « Scanner » toujours visible. Un QR code fixe est posé à chaque palier d’ascenseur avant, d’escalier central et d’ascenseur arrière, sur chaque pont et chaque garage (30 repères `R-5-AV`, `R-5-ES`, `R-5-AR`…). Il contient l’adresse `/guidance?depart=R-5-AV` : l’appareil photo du téléphone suffit. Sans caméra, on saisit le code imprimé sous le QR code, ou on touche le repère sur le plan 2D.
- **Rescanner quand on veut** : chaque scan replace « Vous êtes ici » exactement, recalcule le trajet (même depuis le mauvais pont) et affiche le bon pont. Si le repère est déjà sur le trajet : « Vous êtes sur le bon chemin, étape x/y ». Les derniers repères restent sur le téléphone.
- **Tracé réel** : le trajet est calculé dans le plan du navire (`packages/shared/src/ship-walk.ts`) : grille de marche de 6 cm par pont, construite depuis le modèle 3D (coque, cabines, locaux et leurs portes, cloisons, cages, piliers et rampes des garages). On ne traverse ni mur ni cabine, et on ne change de pont que par les vrais escaliers et ascenseurs (19 cages, 75 paliers). Le plan 2D du guidage dessine ces mêmes murs. Distance = longueur du tracé ; temps = marche à 1,1 m/s + 14 s par étage d’escalier, ou 30 s d’attente + 5 s par étage d’ascenseur. Les repères QR sont posés devant la porte d’un escalier ou d’un ascenseur (hall arrière, central, avant).
- **Trajet** : étapes pont par pont (« Descendez au garage 3 », « Suivez le couloir… »), bouton « Je suis arrivé au pont… ». « Sans escalier » est coché d’office pour un billet PMR ; les ascenseurs signalés en panne sont évités. Les sorties d’évacuation ne font pas partie du guidage.
- **Suivi des pas (entre deux scans)** : « Activer le suivi des pas » utilise l’accéléromètre (comptage des pas, houle filtrée) et le gyroscope (virages ; pas de boussole, faussée par la coque en acier). La position avance le long du trajet, avec un halo d’incertitude qui grandit ; au-delà de 30 m ou après des virages inattendus, l’application propose de rescanner. Le changement de pont se confirme par le bouton ou un scan (pas de baromètre dans le navigateur). Les mesures restent sur le téléphone. Réglage de la longueur de pas ; « Simuler la marche » pour une démonstration sur ordinateur.
- **Place de parking** : 274 places fictives numérotées `garage-file-numéro` (ex. `3-B-12`). Le QR code de la place ouvre `/parking?place=3-B-12` → « Enregistrer ma place ». La place est gardée sur le téléphone d’abord (le garage n’a souvent pas de réseau) puis envoyée au serveur dès que possible ; une place n’est tenue que par un billet par traversée. Les membres d’un groupe voient les places des autres (en violet).
- **QR codes à imprimer** : `/reperes/imprimer` génère la feuille des repères ou des places d’un garage, avec l’adresse du site en cours.
- **Sur un vrai téléphone** : la caméra et les capteurs du navigateur exigent HTTPS. Pour la démo, exposez le site web par un tunnel HTTPS (par exemple `npx localtunnel --port 8081` ou `cloudflared tunnel --url http://localhost:8081`) et l’API de même, avec `EXPO_PUBLIC_API_URL` pointant vers l’adresse HTTPS de l’API. Sur iPhone, l’accès aux capteurs se demande en touchant « Activer le suivi des pas ». Le comptage des pas n’a été vérifié qu’avec des mesures simulées : un essai à bord reste à faire.

### Dossiers de démonstration

Sélecteur discret « Démonstration · changer de dossier » en bas de l’accueil, ou `/?dossier=REF`. « Réinitialiser la démo » remet toutes les données à zéro.

| Référence | Cas |
| --- | --- |
| `DEMO-FAMILLE-001` | 6 voyageurs, voiture, 2 cabines |
| `DEMO-DUO-001` | 2 voyageurs, 1 cabine |
| `DEMO-PMR-001` | accès PMR, véhicule aménagé, 1 cabine (filtre PMR activé d’office) |
| `DEMO-PIETON-001` / `DEMO-VOITURE-001` | billets sans cabine |
| `DEMO-JULIE-001` | cabines 5214 et 5216 déjà choisies (cas « dormir à côté ») |
| `DEMO-AMIS-001` / `DEMO-AMIS-002` | billets à inviter dans un groupe |
| `DEMO-AUTRE-001` | autre traversée (refusé dans un groupe) |

Les horaires, tarifs, capacités et équipements sont fictifs. La géométrie et les itinéraires sont schématiques ; les numéros issus du PDF public de 2022 ne constituent pas un plan actuel validé. La zone chien est explicitement un exemple fictif. La compatibilité Salto reste inconnue. Aucun billet officiel ni paiement réel n’est fourni. Les repères QR, les places de parking et le suivi des pas sont des prototypes : positions et numérotation inventées, à remplacer par le plan réel.

### Préparer les CSV

```sh
npm run plans:import -- docs/plans/exemple-normalise tmp/plan-exemple.json
```

L’importateur vérifie un format intermédiaire interne et génère un JSON sans modifier la base ni le bateau affiché. Les CSV des organisateurs et leur légende restent nécessaires pour écrire l’adaptateur réel. Voir [l’import des plans](docs/plans/IMPORT-CSV.md).

## Backend et données de démonstration

- API Fastify, PostgreSQL, événements WebSocket ; un seul fichier de verrouillage npm pour l’équipe.
- PostgreSQL local est exposé uniquement sur `127.0.0.1:55432`. Les identifiants de `compose.yaml` sont réservés au développement local.
- `DEMO_MODE=true` active la session passager de démonstration et les billets simulés (`DEMO-…`). N’y stocker aucune donnée personnelle réelle. Ce mode est explicitement requis ; il n’est pas activé par défaut dans le serveur.
- Pas de vente, de compte ni d’écran équipage : le module part d’un billet existant. Les cabines choisies sont enregistrées dans `reservation_cabins` (une cabine ne peut appartenir qu’à un billet par traversée).
- Le code de groupe est un mécanisme de démonstration, pas un secret d’accès de production. Seul le capitaine d’un groupe peut valider des cabines pour celui-ci.
- Les sessions de démo utilisent des jetons opaques, stockés sous forme hachée côté serveur. Les paramètres PostgreSQL sont liés, et les réservations concurrentes sont protégées par transaction et contraintes d’unicité.
- `db:seed` est idempotent : il ajoute les données manquantes sans effacer les choix existants. `POST /demo/reset` (bouton « Réinitialiser la démo ») remet les billets, cabines et groupes de démonstration à leur état initial.

## Vérifier le projet

```sh
npm run typecheck
npm test
npm run test:mobile-core
npm run test:integration
npm run build:web
```

Les tests d’intégration nécessitent PostgreSQL et créent leur propre schéma temporaire, qu’ils suppriment après le test. Ils n’effacent pas le schéma de développement.

## Distribution

Les profils sont dans `apps/mobile/eas.json` : `development` pour le développement, `preview` pour une build autonome interne (APK sur Android, appareils enregistrés sur iOS), `production` pour la distribution via les stores/TestFlight.

Avant toute diffusion, choisir les identifiants définitifs, configurer le projet Expo et la signature Apple, fournir l’URL HTTPS du backend et valider sur appareils physiques. Aucun compte distant, envoi TestFlight ou publication n’est effectué par la création du socle.

## Préparation

- [Concept, fonctionnalités et idées](docs/CONCEPT-ET-IDEES.md)
- [Stack proposée, distribution et plan de développement](docs/STACK-ET-PLAN-DEV.md)
- [Organisation proposée des dossiers](docs/ORGANISATION-PROJET.md)
- [Plans publics des navires et sources](docs/plans/SOURCES.md)
- [Recherche du parcours officiel et proposition de sélection 3D](docs/RECHERCHE-PARCOURS-ET-3D.md)
- [Définition proposée des trois écrans de réservation](docs/ECRANS-RESERVATION-3D.md)
- [État de la réservation et du bateau 3D](docs/ETAT-RESERVATION-3D.md)

Le socle se trouve dans `apps/mobile`, `apps/api` et `packages/shared`. Les projets natifs générés par Expo et les fichiers `.env` locaux sont ignorés par Git.

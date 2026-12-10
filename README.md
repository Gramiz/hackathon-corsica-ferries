# hackathon-corsica-ferries

Module web responsive pour choisir les numéros de cabines d’une réservation existante et se repérer à bord. Le code commun reste aussi utilisable par les applications iOS et Android.

**Livrable principal : le web**, confirmé le 9 décembre 2026 à partir du sujet officiel. Bateau 3D, choix de cabines proches et retour de sélection vers une réservation de démonstration sont disponibles. Voir [l’état web et les prochaines étapes](docs/ETAT-WEB.md). Les anciens états mobile restent dans [l’historique 3D](docs/ETAT-RESERVATION-3D.md) et [l’historique du socle](docs/ETAT-PREMIER-JET.md).

La direction **Traversée de nuit** est appliquée à l’écran web du bateau : scène interactive blanche et jaune sur fond marin nocturne, résumé de sélection et repères de ponts. Le [design](DESIGN.md) et la [revue visuelle](design-qa.md) décrivent le résultat et les limites ; les plans officiels restent à intégrer.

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

1. **Dossier existant** : l’API fournit traversée, voyageurs, nombre exact et liste des cabines disponibles.
2. **Choix sur le bateau** : design « Traversée de nuit », modes 3D/plan/liste, propositions de cabines proches et sélection manuelle. Le navire affiché est le Mega Serena : coque, ponts 7, 8 et 11, cloisons, cages d’escaliers, sorties et garages d’après ses plans. Les cabines des ponts 4, 5 et 6 restent un relevé de démonstration issu du plan public Mega Regina.
3. **Retour au dossier** : validation côté serveur, puis retour des numéros ; aucune réservation ou retenue de disponibilité créée par le module.
4. **Orientation à bord** : départ manuel ou lien d’un repère, destination cabine ou service, trajet sans escalier et incidents simulés.
5. **Intégration** : `/integration-host.html` ouvre le module `/embed` dans une iframe ; le même point d’entrée prépare l’affichage en WebView.

L’ancien parcours de vente fictive reste à `/search`. Les écrans compte, groupe et équipage sont des outils secondaires de démonstration ; ils ne constituent pas une intégration réelle au système de la compagnie.

Les horaires, tarifs, capacités et équipements sont fictifs. La géométrie et les itinéraires sont schématiques ; les numéros issus du PDF public de 2022 ne constituent pas un plan actuel validé. La zone chien est explicitement un exemple fictif. La compatibilité Salto reste inconnue. Aucun billet officiel, paiement réel, suivi automatique ou scanner QR n’est fourni.

### Préparer les CSV

```sh
npm run plans:import -- docs/plans/exemple-normalise tmp/plan-exemple.json
```

L’importateur vérifie un format intermédiaire interne et génère un JSON sans modifier la base ni le bateau affiché. Les CSV des organisateurs et leur légende restent nécessaires pour écrire l’adaptateur réel. Voir [l’import des plans](docs/plans/IMPORT-CSV.md).

## Backend et données de démonstration

- API Fastify, PostgreSQL, événements WebSocket ; un seul fichier de verrouillage npm pour l’équipe.
- PostgreSQL local est exposé uniquement sur `127.0.0.1:55432`. Les identifiants de `compose.yaml` sont réservés au développement local.
- `DEMO_MODE=true` active les sessions publiques passager/équipage et les comptes de test du prototype. N’y stocker aucune donnée personnelle réelle. Ce mode est explicitement requis ; il n’est pas activé par défaut dans le serveur.
- Les permissions sont contrôlées dans l’API ; les sessions d’un groupe ne donnent pas accès aux réservations d’un autre groupe. Le code de groupe reste un mécanisme de démonstration, pas un secret d’accès de production.
- Les comptes de test sont indépendants de Corsica Club, avec mots de passe dérivés par scrypt et sessions opaques hachées. Les profils ne transforment pas les codes de groupe en contrôle d’accès de production.
- Les sessions de démo utilisent des jetons opaques, stockés sous forme hachée côté serveur. Les paramètres PostgreSQL sont liés, et les réservations concurrentes sont protégées par transaction et contraintes d’unicité.
- `db:seed` est idempotent : il ajoute les données manquantes sans effacer les réservations existantes.

## Vérifier le projet

```sh
npm run typecheck
npm test
npm run test:integration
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

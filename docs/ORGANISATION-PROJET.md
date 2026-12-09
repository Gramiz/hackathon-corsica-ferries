# Organisation proposée du projet

Préparée le 7 décembre 2026. Le socle est maintenant initialisé dans `apps/mobile`, `apps/api` et `packages/shared`. L’arborescence détaillée décrit également les dossiers qui seront extraits au fil des fonctionnalités ; seuls les dossiers ayant un contenu sont créés.

## Principe

Un seul dépôt Git, organisé avec les workspaces npm : une application mobile, une API et un petit package TypeScript partagé. Garder la documentation et les références déjà présentes.

```text
hackathon-corsica-ferries/
├── apps/
│   ├── mobile/                         # Application Expo iOS et Android
│   │   ├── src/
│   │   │   ├── app/                    # Routes et layouts Expo Router
│   │   │   │   ├── _layout.tsx
│   │   │   │   ├── (tabs)/             # Onglets natifs du parcours passager
│   │   │   │   └── crew/               # Routes du parcours équipage
│   │   │   ├── features/
│   │   │   │   ├── booking/            # Choix des cabines et réservation
│   │   │   │   ├── groups/             # Voyager ensemble
│   │   │   │   ├── trip/               # Voyage, billet et cabine réservée
│   │   │   │   ├── guidance/           # Plan, position, itinéraire et aide
│   │   │   │   └── crew/               # Tournées, demandes et incidents
│   │   │   ├── components/             # Composants visuels réutilisés
│   │   │   ├── theme/                  # Couleurs, espaces et typographie
│   │   │   └── lib/                    # API, WebSocket, stockage et accès natifs
│   │   ├── assets/                     # Images, polices et éléments du plan
│   │   ├── .env.example
│   │   ├── app.config.ts
│   │   ├── eas.json
│   │   └── package.json
│   └── api/                            # Backend Fastify
│       ├── src/
│       │   ├── app.ts                  # Assemblage du serveur
│       │   ├── server.ts               # Démarrage réseau
│       │   ├── modules/
│       │   │   ├── auth/               # Sessions et permissions
│       │   │   ├── ships/              # Navires, cabines et disponibilités
│       │   │   ├── bookings/           # Réservations et validation concurrente
│       │   │   ├── groups/             # Membres et choix du groupe
│       │   │   ├── crew/               # Demandes d’ouverture et tournées
│       │   │   └── incidents/          # Passages et équipements indisponibles
│       │   ├── plugins/                # Base, authentification et WebSocket
│       │   └── config/                 # Lecture et validation de configuration
│       ├── db/
│       │   ├── migrations/             # Évolution du schéma PostgreSQL
│       │   └── seeds/                  # Prix, réservations et comptes de démo
│       ├── test/                       # Tests d’intégration importants
│       ├── .env.example
│       ├── Dockerfile
│       └── package.json
├── packages/
│   └── shared/                         # TypeScript indépendant des plateformes
│       ├── src/
│       │   ├── contracts/              # Formats des requêtes, réponses et événements
│       │   ├── models/                 # Cabine, groupe, réservation et incident
│       │   ├── navigation/             # Graphe, distances et calcul de trajet
│       │   └── data/ships/             # Référence géométrique du navire de démo
│       └── package.json
├── docs/                               # Concept, choix techniques et présentation
│   ├── plans/                          # PDF publics originaux et leurs sources
│   └── references/                     # Références visuelles
├── compose.yaml                        # PostgreSQL et lancement du backend
├── package.json                        # Workspaces et commandes communes
├── package-lock.json                   # Versions de dépendances verrouillées
├── tsconfig.base.json                  # Configuration TypeScript commune
├── .gitignore
└── README.md                           # Installation et démarrage en équipe
```

Les sous-dossiers sont créés lorsqu’ils ont un contenu utile ; éviter les fichiers et abstractions vides pour remplir le schéma.

## Application mobile

- `src/app` contient les routes et leurs réglages : les écrans métier sont importés depuis `features`.
- Chaque fonctionnalité regroupe ses écrans, ses petits composants spécifiques et ses hooks. Une personne peut travailler sur `groups`, une autre sur `guidance`.
- `components` ne reçoit que les éléments utilisés dans plusieurs fonctionnalités.
- `theme` centralise les couleurs Corsica Ferries et les règles visuelles communes.
- Les différences iOS/Android restent dans l’application, avec des fichiers `.ios.tsx` et `.android.tsx` uniquement quand elles sont nécessaires.
- La barre d’onglets native est déclarée dans le layout du parcours passager. Le parcours équipage possède son propre accès ; masquer un écran ne remplace pas les permissions serveur.
- Les préférences d’accessibilité s’appliquent à l’ensemble des fonctionnalités ; ne pas isoler l’accessibilité dans un écran facultatif.

## API

- Une seule API Fastify et une base PostgreSQL pour le prototype.
- Un module expose ses routes et sa logique de service ; ajouter d’autres couches seulement si elles résolvent un besoin concret.
- Les transactions de réservation et le contrôle des rôles restent côté serveur.
- `db/migrations` décrit la base, `db/seeds` permet de recréer un scénario de démonstration connu.
- Les messages WebSocket suivent les formats de `shared/contracts` et ne sont envoyés qu’après la validation des opérations persistantes.
- Les tests prioritaires portent sur les doubles réservations, les permissions et l’unicité des demandes d’ouverture.
- Le choix de la bibliothèque d’accès PostgreSQL reste à fixer au moment de créer le socle ; il ne justifie pas un package supplémentaire à lui seul.

## Code partagé

Le package `shared` contient uniquement du code utilisable par le serveur et le mobile : types, contrats, données statiques du navire et calculs purs de navigation.

- Aucun composant React Native, accès à PostgreSQL, lecture du système de fichiers ou secret serveur dans ce package.
- La géométrie du bateau a une source commune pour aligner le plan, les trajets et le calcul de proximité.
- Prix et disponibilités actuels viennent de l’API ; une valeur statique de démonstration ne doit pas devenir une disponibilité supposée après une panne réseau.
- Les tests du calcul d’itinéraire sont placés près de ce code : blocage d’un passage, contrainte sans escalier et absence de chemin compatible.

## Lancement en équipe

- Une installation npm depuis la racine et un seul fichier de verrouillage.
- Des commandes racine explicites sont prévues pour lancer le mobile, l’API, les tests et la base. Elles seront documentées et vérifiées lorsque le socle existera.
- Le mobile et l’API possèdent chacun un `.env.example` ; leurs fichiers `.env` locaux restent ignorés par Git.
- L’URL publique de l’API peut être dans la configuration mobile ; les secrets de session et identifiants PostgreSQL restent côté serveur.
- Chaque développeur peut avoir sa base locale avec les mêmes données initiales.
- Pour un test à deux téléphones, les deux appareils pointent vers la même API accessible sur le réseau.
- Garder les modifications de configuration racine limitées et coordonnées pour réduire les conflits Git.

## Documentation officielle de référence

[Expo — Work with monorepos](https://docs.expo.dev/guides/monorepos/) : les workspaces npm sont pris en charge ; la configuration Metro d’Expo gère automatiquement les monorepos modernes. Partir de cette configuration plutôt que d’ajouter des contournements manuels.

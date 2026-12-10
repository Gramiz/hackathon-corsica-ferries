# Préparer les plans CSV

Les fichiers officiels et leur légende n’ont pas encore été reçus. L’importateur traite un **format intermédiaire interne** ; il ne prétend pas interpréter le format inconnu des organisateurs. À réception, un adaptateur devra transformer leur grille ou leurs colonnes vers ce modèle après vérification des unités, portes, escaliers, ascenseurs et catégories.

## Essai reproductible

```sh
npm run plans:import -- docs/plans/exemple-normalise tmp/plan-exemple.json
```

Le dossier d’exemple est entièrement synthétique. Le script produit un JSON `VesselPlan`, sans modifier PostgreSQL ni le navire affiché. Il s’arrête en cas de doublon, colonne invalide, géométrie non finie, dimension négative, pont absent, porte sur un autre pont ou liaison vers un nœud inconnu.

## Format intermédiaire

Un dossier par navire. Identifiants conservés comme chaînes, y compris les zéros initiaux. CSV UTF-8, BOM accepté, virgule ou point-virgule, guillemets doublés et champs multilignes acceptés.

| Fichier | Colonnes |
| --- | --- |
| `vessel.json` | Objet avec `vesselId`, `name`, `source`, `illustrative` |
| `decks.csv` | `id,label` |
| `cabins.csv` | `id,deck,x,y,width,height,doorNode,capacity,accessible,window,phoneKey` |
| `nodes.csv` | `id,deck,x,y,label` |
| `edges.csv` | `id,from,to,cost,stairs` |
| `places.csv` | `id,deck,label,category,nodeId` |

`capacity`, `accessible`, `window`, `phoneKey` acceptent une valeur vide ou `unknown` : elles deviennent `null`. Les booléens connus utilisent `true` ou `false`. Aucune capacité, accessibilité, clé Salto ou fenêtre n’est inventée depuis la position d’une cabine. Les tarifs et disponibilités relèvent du moteur de réservation et ne font pas partie du plan.

Toutes les coordonnées d’un navire doivent partager le même repère. `cost` est un coût de parcours positif, pas une durée ou une distance en mètres par défaut. `stairs` est obligatoire pour chaque liaison ; l’absence d’information ne produit pas un passage déclaré accessible. Les connexions aux ascenseurs et entre ponts doivent être explicites. Le contrôle automatique des références ne prouve pas l’exactitude physique ni la continuité d’un parcours.

## Branchement des données réelles

Le modèle peut représenter plusieurs navires et des ponts alphanumériques, indépendamment du dessin. L’API expose actuellement le plan du Mega Regina de démonstration (`illustrative: true`). Le JSON importé est une étape de préparation, pas un chargement automatique de données inconnues en production.

À réception des CSV : écrire leur adaptateur, contrôler un pont avec les coaches, vérifier les portes et parcours, synchroniser les identifiants avec les disponibilités, puis remplacer le catalogue de démo dans l’API et le rendu. Le rendu 3D actuel et les règles de cabines du mock restent spécialisés sur le Mega Regina : l’extension graphique à un autre navire n’est pas encore validée. Conserver la liste et le plan comme alternatives pendant ce branchement.

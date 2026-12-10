# Intégration du module de choix de cabines

État du 10 décembre 2026, à partir des cinq pages du sujet transmises par l’équipe. Le site GWT/Java conserve la réservation et les disponibilités ; l’application fournit un module web et une API simulée. La liaison avec les outils réels reste à convenir avec les coaches.

## Essayer le parcours

Démarrer PostgreSQL, l’API et le web selon le README, puis ouvrir `/` (ou `/?dossier=DEMO-FAMILLE-001`). L’accueil affiche le billet ; « Choisir mes cabines » ouvre le navire ; choisir exactement le nombre prévu et valider. Les cabines sont enregistrées sur le billet et l’accueil affiche la confirmation. « Me guider jusqu’à ma cabine » montre ensuite un trajet schématique.

La page HTML indépendante `/integration-host.html` ouvre réellement `/embed` dans une iframe et reçoit les numéros par `postMessage`. Son code peut servir d’exemple à un intégrateur GWT ; il ne charge aucune bibliothèque GWT et ne remplace pas le moteur existant.

L’ancien parcours de vente fictive (`/search`, `/checkout`…) et les écrans compte, groupe et équipage ont été retirés : le module part toujours d’un billet existant.

## API du mock

Les appels utilisent la session passager de démonstration (`POST /demo/sessions`), envoyée dans `Authorization: Bearer …`. `DEMO_MODE=true` est requis pour les billets simulés. Ils ne contiennent aucune donnée personnelle réelle.

| Appel | Comportement |
| --- | --- |
| `GET /demo/reservations` | Liste des billets de démonstration (sélecteur de l’accueil) |
| `GET /reservations/:ref` | Billet complet : traversée, voyageurs, véhicule, cabines enregistrées (avec « choisie par » et « à côté de »), groupe, rôle dans le groupe (`captain`, `member` ou `null`), billet lié |
| `GET /selection/contexts/:ref` | Contexte de choix : seul (`mode: "single"`) ou groupe (`mode: "group"`, quota cumulé, membres, `readOnly` pour un invité) |
| `POST /selection/validate` | Reçoit `{ "contextId": "…", "cabinIds": ["5212", "5218"], "linkedRef": "DEMO-JULIE-001" }` (`linkedRef` facultatif) ; enregistre et renvoie `status: "recorded"` et, en groupe, `assignments` (cabines par billet) |
| `GET /selection/neighbours?ref=…&linked=…&count=2` | Cabines voisines libres proposées autour des cabines du billet lié (`proposal`) et autres candidates (`candidates`) |
| `POST /groups` | `{ "ref": "…" }` → crée un groupe, renvoie le code `MER-1234` (201) |
| `POST /groups/join` | `{ "code": "mer 1234", "ref": "…" }` → rejoint (même traversée, 4 billets au plus) |
| `POST /groups/:id/leave` | `{ "ref": "…" }` → quitte ; le capitaine dissout le groupe |
| `GET /groups/:id` | Membres du groupe |
| `PUT /reservations/:ref/parking` | `{ "spotId": "3-B-12" }` (saisie souple : `3 b 12`) → enregistre ou remplace la place du véhicule et renvoie le billet (`parking: { spotId, savedAt }`). 404 billet inconnu, 422 billet sans véhicule, 400 place inconnue, 409 place déjà prise sur la traversée |
| `DELETE /reservations/:ref/parking` | Efface la place enregistrée |
| `POST /demo/reset` | Remet les données de démonstration à zéro |
| `GET /vessels/mega-regina/plan` | Ponts, cabines, lieux, nœuds et liaisons ; source et statut illustratif explicites |
| `POST /vessels/mega-regina/routes` | Reçoit `{ "from": "5-corridor-1", "to": "poi-palace", "stepFree": true }`, applique les incidents actifs et renvoie le trajet simulé |

Le contexte contient `version`, `contextId`, `reservationId`, `journey`, `requiredCabinCount` (0 à 4 par billet, 16 en groupe), `availableCabinIds`, `currentCabinIds`, `fixedCabinIds`, `expiresAt`. Le nombre et la liste proviennent du serveur ; le client ne peut pas les remplacer.

La validation contrôle le billet et son groupe, l’expiration, le nombre exact, l’unicité, la capacité, le besoin PMR, la liste autorisée et la disponibilité courante en base, dans une transaction. En groupe, seule la session du capitaine peut valider (403 pour un invité) et la répartition entre billets est calculée côté serveur : PMR d’abord, puis capitaine, puis invités par ordre d’arrivée, cabines proches regroupées.

Une quantité incorrecte donne 400 ; une cabine prise entre-temps, 409 ; un contexte absent, expiré ou ouvert par une autre session, 410. Le contexte dure 30 minutes en mémoire du serveur de démonstration : après redémarrage de l’API, rouvrir le billet. Dans le système réel, l’enregistrement final restera du ressort du moteur de la compagnie.

## Contrat avec la page hôte

1. L’hôte charge `/embed?hostOrigin=ORIGINE_ENCODEE`.
2. Le module émet `{ type: "corsica.selection.ready", version: 1, requestId: "" }`.
3. L’hôte envoie au `contentWindow` de cette iframe :

```json
{
  "type": "corsica.selection.open",
  "version": 1,
  "requestId": "identifiant-unique-de-cet-echange",
  "reservationId": "DEMO-FAMILLE-001"
}
```

4. Le module charge le contexte par API et émet `corsica.selection.opened` avec le nombre prévu.
5. Après validation serveur, il émet `corsica.selection.completed` avec `requestId` et `result` ; `result.cabinIds` contient les numéros. Annuler émet `corsica.selection.cancelled`. Une erreur de chargement émet `corsica.selection.error` avec un message.

Le module vérifie `event.source`, l’origine exacte, la version et la forme des messages. La page hôte vérifie également la source, l’origine, le dossier et `requestId`. Aucun message de résultat n’est envoyé avec une origine `*`.

Même origine autorisée par défaut. Pour un hôte d’une autre origine, ajouter explicitement son origine à `EXPO_PUBLIC_HOST_ORIGINS` avant de reconstruire le web. Cette variable publique ne doit contenir aucun secret. Ajouter séparément l’origine du **module** à `CORS_ORIGINS` de l’API. L’iframe proposée est une stratégie d’intégration à valider avec les coaches, pas une interface officielle déjà convenue.

## WebView de l’application existante

Le même module web est utilisable avec `/embed?webview=1&reservationId=DEMO-FAMILLE-001`. L’adaptateur fourni détecte `window.ReactNativeWebView.postMessage` et y transmet les événements sérialisés en JSON. L’application hôte doit implémenter ce pont et limiter la navigation aux URL approuvées. Un autre conteneur WebView devra adapter cette petite liaison.

Ce pont est préparé dans le code ; il n’a pas été exécuté dans la WebView officielle, qui n’est pas disponible. L’authentification de production et le transfert d’un dossier réel devront remplacer les sessions et références publiques du mock. Aucun jeton n’est à placer dans les URL.

## Guidage et repères

Adresses encodées dans les QR codes (une adresse web : l’appareil photo du téléphone suffit) :

| QR code | Adresse | Effet |
| --- | --- | --- |
| Palier (30 repères `R-<pont>-AV/ES/AR`) | `/guidance?depart=R-5-AV` | Place « Vous êtes ici » sur ce palier ; destination : première cabine du billet |
| Place de parking (`3-B-12`) | `/parking?place=3-B-12` | Propose d’enregistrer la place pour le véhicule du billet |

Autres paramètres de `/guidance` : `cabin=5212`, `place=<id de service>`, `vers=vehicule` (place enregistrée). `from=<nœud>` reste accepté. `/reperes/imprimer` produit la feuille de QR codes avec l’origine du site courant.

Côté web, le guidage calcule un tracé à pied dans les couloirs (`walkRoute`, `ship-walk.ts`) : murs, cabines et cages respectés, changement de pont uniquement par les vrais escaliers et ascenseurs, temps estimé. L’API `/routes` garde l’ancien graphe schématique (application native). Le graphe distingue marches et liaisons sans escalier ; les garages 2, 3 et 3C y sont reliés par l’escalier central et les deux ascenseurs. Les itinéraires d’évacuation sont exclus. Le suivi des pas (accéléromètre, gyroscope) tourne entièrement dans le navigateur ; aucune mesure n’est envoyée. La caméra et les capteurs exigent HTTPS. Les positions des repères, la numérotation des places, la zone chien de démonstration et les liaisons des ponts de services sont fictives. Les équipements d’accessibilité réels devront être vérifiés. La compatibilité avec une clé mobile reste inconnue (`phoneKey: null`) ; aucune ouverture Salto n’est annoncée.

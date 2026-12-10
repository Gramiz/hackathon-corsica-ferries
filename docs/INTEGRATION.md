# Intégration du module de choix de cabines

État du 10 décembre 2026, à partir des cinq pages du sujet transmises par l’équipe. Le site GWT/Java conserve la réservation et les disponibilités ; l’application fournit un module web et une API simulée. La liaison avec les outils réels reste à convenir avec les coaches.

## Essayer le parcours

Démarrer PostgreSQL, l’API et le web selon le README, puis ouvrir `/` : choisir un dossier Famille, Duo ou Accès adapté, ouvrir le bateau, choisir exactement le nombre prévu et valider. Les numéros reviennent au dossier. Le bouton de guidage montre ensuite un trajet schématique vers la cabine ou un service.

La page HTML indépendante `/integration-host.html` ouvre réellement `/embed` dans une iframe et reçoit les numéros par `postMessage`. Son code peut servir d’exemple à un intégrateur GWT ; il ne charge aucune bibliothèque GWT et ne remplace pas le moteur existant.

L’ancien parcours de vente fictive est conservé à `/search` comme banc de test. Il ne fait plus partie de l’entrée principale du livrable web.

## API du mock

Les appels utilisent la session passager de démonstration existante, envoyée dans `Authorization: Bearer …`. `DEMO_MODE=true` est requis pour les dossiers simulés. Ils ne contiennent aucune donnée personnelle réelle.

| Appel | Comportement |
| --- | --- |
| `GET /selection/contexts/DEMO-FAMILLE-001` | Dossier de 6 voyageurs, exactement 2 cabines |
| `GET /selection/contexts/DEMO-DUO-001` | Dossier de 2 voyageurs, exactement 1 cabine |
| `GET /selection/contexts/DEMO-PMR-001` | Dossier de 2 voyageurs, 1 cabine adaptée |
| `POST /selection/validate` | Reçoit `{ "contextId": "…", "cabinIds": ["6101", "6103"] }` |
| `GET /vessels/mega-regina/plan` | Ponts, cabines, lieux, nœuds et liaisons ; source et statut illustratif explicites |
| `POST /vessels/mega-regina/routes` | Reçoit `{ "from": "5-corridor-1", "to": "poi-palace", "stepFree": true }`, applique les incidents actifs et renvoie le trajet simulé |

Le contexte contient `version`, `contextId`, `reservationId`, `journey`, `requiredCabinCount`, `availableCabinIds`, `expiresAt`. Le nombre et la liste proviennent du serveur. Le client ne peut pas les remplacer en envoyant une quantité, un voyage ou un prix différent.

La validation contrôle le dossier et son groupe, l’expiration, le nombre exact, l’unicité, la capacité, le besoin adapté, la liste autorisée et la disponibilité courante en base. Elle renvoie le contexte, la réservation, le navire, la traversée et les identifiants choisis, avec un total indicatif recalculé côté serveur et `status: "selection"`.

Une quantité incorrecte donne 400 ; une disponibilité modifiée, 409 ; un contexte absent, expiré ou appartenant à un autre groupe, 410. Le contexte dure 30 minutes et reste en mémoire du serveur de démonstration : après redémarrage de l’API, rouvrir le dossier. Aucun blocage ni réservation n’est créé. L’attribution définitive et la résolution de concurrence à cette étape restent du ressort du moteur de la compagnie.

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

`/guidance?from=5-corridor-1&place=palace` identifie un départ fixe et une destination service. `?cabin=6101` identifie une cabine. Un lien de repère peut être encodé en QR par l’hôte ; aucun scanner caméra ni suivi automatique n’est implémenté. Le choix manuel reste disponible.

Le graphe distingue marches et liaisons sans escalier. Les itinéraires d’évacuation sont exclus. Les positions, la zone chien de démonstration et les liaisons ajoutées aux ponts de services sont fictives. Les équipements d’accessibilité réels devront être vérifiés. La compatibilité avec une clé mobile reste inconnue (`phoneKey: null`) ; aucune ouverture Salto n’est annoncée.

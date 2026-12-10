# Sujet officiel : périmètre et démonstration

Adaptation du 10 décembre 2026 à partir des cinq photographies du dossier. Les consignes des documents définissent le produit ; les idées facultatives ne sont pas toutes des fonctionnalités exigées.

## Comprendre les besoins

Le dossier décrit deux problèmes : au check-in, le passager distingue mal l’emplacement de sa cabine et sa relation aux services ; à bord, il trouve difficilement sa cabine et les points d’intérêt. Les scénarios ci-dessous sont des hypothèses de travail tirées du brief, pas le résultat d’entretiens déjà réalisés.

| Passager | Friction à résoudre | Scénario de prototype |
| --- | --- | --- |
| Famille avec deux cabines déjà réservées | Difficulté à choisir des emplacements proches | Dossier à 6 voyageurs et 2 cabines, propositions de proximité expliquées, choix manuel possible |
| Personne demandant une cabine adaptée | Distinguer équipement de cabine et accès par les circulations | Cabine adaptée exigée et option sans escalier ; aucun repli silencieux par les marches |
| Passager accompagné d’un chien | Trouver un service utile et son pont | Zone chien explicitement fictive dans la démo, recherche et trajet à remplacer avec les données officielles |
| Passager découvrant le navire | Ne connaît pas sa position ni le pont d’un restaurant | Départ manuel ou lien d’un repère, recherche de destination, instructions écrites entre ponts |

La vidéo du check-in et les échanges avec les coaches devront confirmer l’ordre des étapes, les contraintes d’attribution et la légende des CSV.

## Options considérées et choix

Un plan seul est léger et précis pour les déplacements. Une vue 3D seule situe mieux les ponts mais impose une manipulation parfois difficile sur téléphone. Le prototype retient une vue 3D schématique accompagnée d’un mode plan et d’une liste, puis un guidage écrit avec plans par pont. Le design « Traversée de nuit » est conservé. Le réalisme graphique ne remplace pas l’utilité, la fluidité et l’explication des choix.

Le module s’ajoute à une réservation existante : il n’essaie pas de remplacer GWT/Java. L’entrée web principale ne demande plus de ressaisir ports, date, véhicule ou paiement. Les anciens écrans de vente restent un banc de test secondaire.

## État par exigence

| Attendu | État du prototype |
| --- | --- |
| Application web, fullstack, adaptée au téléphone | React/Expo Web, API REST Fastify et PostgreSQL ; version responsive conservée |
| Dossier avec cabines disponibles et nombre à choisir | Mock serveur avec 3 scénarios ; quota et liste vérifiés côté serveur |
| Retour des numéros choisis au moteur hôte | Page HTML indépendante + iframe + échange typé et corrélé ; aucune réservation officielle créée |
| Intégration au site GWT sans le reconstruire | Exemple d’hébergement du module et contrat documentés ; validation avec le système réel en attente |
| Usage dans une WebView existante | Route web et adaptateur de pont disponibles ; conteneur officiel non testé |
| Données des ponts, cabines, lieux et accès par API | Catalogue de démonstration exposé ; importateur d’un format intermédiaire validé |
| Plans CSV fournis | En attente des fichiers, de leur légende et de l’adaptateur au format réel |
| Choix puis orientation vers cabine et services | Parcours fonctionnel dans le navigateur, trajets schématiques et incidents d’ascenseur |
| Extension à toute la flotte | Modèle d’import par navire préparé ; rendu et mock spécialisés Mega Regina à généraliser après réception des données |
| Synthèse de réflexion et architecture | Ce document, `INTEGRATION.md` et `plans/IMPORT-CSV.md` |

## Démonstration proposée — cinq minutes

1. 30 s : présenter les deux frictions du brief et le scénario familial.
2. 90 s : ouvrir le dossier existant avec 2 cabines prévues, obtenir une proposition, la modifier sur le bateau ou dans la liste et valider.
3. 90 s : montrer les numéros reçus dans la page hôte, puis un trajet vers la cabine et un restaurant ; montrer l’option sans escalier et l’effet d’un incident.
4. 60 s : expliquer données → API → module web → GWT/WebView, et le rôle du moteur hôte.
5. 30 s : expliquer les limites honnêtes et le remplacement des données de démonstration par les CSV officiels.

## Limites assumées

Le choix ne bloque pas une cabine : l’attribution finale et sa concurrence appartiennent au moteur existant. Les sessions de groupe et dossiers publics sont réservés au mock. Les contextes expirent après 30 minutes et ne survivent pas au redémarrage de l’API. L’authentification de production doit venir du système hôte.

Pas de paiement réel, suivi de position, scanner QR, ouverture physique Salto ou système d’évacuation. Le cache d’état existant n’est pas une garantie de fonctionnement hors connexion de toute l’application. Les caractéristiques et tarifs sont fictifs ; `phoneKey` reste inconnu. Les trajets n’ont pas été validés sur un navire. Les tests navigateur ne remplacent pas une validation Safari/iPhone 14 ou dans la WebView officielle.

Les classements de la fiche sont conservés comme indication de priorité, sans les transformer en pondérations officielles. La stratégie privilégie les usages, l’expérience et l’intégration avant les fonctionnalités supplémentaires.

# État web — 10 décembre 2026

Le sujet officiel demande un module web pour choisir les numéros de cabines au check-in et s’orienter à bord. L’interface « Traversée de nuit » est conservée. Le moteur GWT/Java reste responsable des réservations et disponibilités ; l’usage mobile cible la WebView de l’application existante.

## Disponible

- Accueil sur un dossier existant : famille, duo ou besoin adapté. L’ancien parcours de vente fictive reste à `/search` comme banc de test.
- API mock : contexte serveur, nombre exact de cabines, liste autorisée, durée de 30 minutes. Contrôles de quota, doublons, capacité, besoin adapté, groupe, expiration et disponibilité actuelle.
- Bateau 3D, plan et liste ; sélection manuelle et propositions de proximité respectant le nombre prévu. Le design nocturne, les couleurs, la caméra responsive et les performances de rendu à la demande sont conservés.
- Page hôte HTML `/integration-host.html` : ouverture réelle de `/embed` dans une iframe, échange d’événements vérifiant origine/source/version/identifiant, puis retour des numéros après validation serveur. Aucune réservation ni retenue créée par la sélection.
- Route web préparée pour une WebView avec pont `ReactNativeWebView.postMessage`. Le conteneur officiel reste à tester.
- Recherche de destinations cabine, restaurants, réception, boutique, espace enfants et zone chien fictive. Plans par pont et instructions écrites ; option sans escalier et prise en compte des incidents d’ascenseur. Point de départ manuel ou lien d’un repère fixe.
- Plan structuré et calcul de trajet exposés par API ; modèle intermédiaire d’import CSV avec validation des identifiants, géométries, ponts et accès. Les équipements inconnus restent `null`.

## Vérification

TypeScript et export web vérifiés. 15 tests du domaine et de l’import, 11 tests d’intégration PostgreSQL dans un schéma isolé. Le parcours famille à 2 cabines a été parcouru dans l’application et dans la page hôte indépendante, jusqu’au retour des numéros. Le format 390 × 844 a été vérifié pour la sélection et le guidage ; le scénario duo refuse l’ajout d’une deuxième cabine.

Les tests navigateur sont réalisés dans le navigateur intégré sur ordinateur, avec viewport mobile émulé. Pas de validation physique iPhone 14, Safari mobile ou WebView officielle. Les données commerciales et les trajets restent simulés.

## À réception des données officielles

Examiner les CSV et la vidéo du check-in, documenter la légende et les unités avec les coaches, puis écrire l’adaptateur vers le format intermédiaire. Contrôler les portes et passages, relier les identifiants au moteur de disponibilités et remplacer le catalogue de démo. Le modèle d’import est par navire ; le rendu actuel et le mock restent spécialisés Mega Regina, l’extension graphique à la flotte n’est pas encore validée.

Pas de scanner QR, suivi continu, ouverture Salto, paiement réel ou fonctionnement hors connexion complet. Aucun système officiel n’est connecté.

## Documents de référence

- [Conformité, réflexion et scénario de démonstration](CONFORMITE-DU-SUJET.md)
- [Contrat API et intégration GWT/WebView](INTEGRATION.md)
- [Préparation des CSV](plans/IMPORT-CSV.md)
- [Design conservé](../DESIGN.md)
- [Revue visuelle de la refonte](../design-qa.md)

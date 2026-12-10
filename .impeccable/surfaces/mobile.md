# Socle mobile : cabines et arrivée

Mode : Operate. Périmètre de cette itération : téléphones iOS et Android ; iPad/tablette non ciblés pour le moment.

## Direction contract

THESIS: choisir une cabine dans le contexte du bateau, puis comprendre son accès ; le plan et ses états sont le centre de l’expérience.

OWN-WORLD: bleu Corsica #252B6A, jaune #FFED00, surfaces claires et variante sombre, typographie système, contrôles natifs. La marque s’exprime dans la sélection et les actions, sans remplacer la navigation système.

STORY: le passager choisit des cabines pour son groupe, obtient un billet de démo et rejoint sa cabine. L’équipage indique les incidents et traite les ouvertures.

FIRST VIEWPORT: Réserver, ports/date/voyageurs/véhicule ; résultats de traversées puis bateau 3D plein écran avec retour, ponts inférieurs/supérieurs et cabines. Les onglets système Réserver/Mes voyages/Mon groupe/Compte sont masqués uniquement dans cette exploration immersive. La fiche de cabine apparaît au toucher. Direction explicitement confirmée par l’utilisateur le 7 décembre 2026 : « tout l’ecrant soit le bateau » et « tout les cabinne du bateau ». Rendu non revérifié à sa demande de suspendre les tests.

FORM: seed: none (pinned), « map interactif du bateau pour choisir sa cabinne », « on vois aussi leur prix », « la barre d’onglets native en bas », UX/UI cohérente avec Corsica Ferries.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Parcours à bord — 10 décembre 2026

La demande actuelle remplace le parcours initial de vente par Carte / Services / Mon billet. Ouverture sur la carte, intro identique au web pendant la préparation réelle de la 3D, modèle web réutilisé. Onglets système persistants, formulaires présentés en feuille native, SF Symbols, zones tactiles de 48 points, texte redimensionnable, variantes clair/sombre et Réduire les animations. Le scan QR et le choix manuel définissent le départ. La destination et le trajet sont partagés entre les sections. Voir [APP-NATIVE.md](../../docs/APP-NATIVE.md) pour les sources Apple, le partage du code et les limites de validation.

### Carte immersive et billet

La carte 3D est libérée de son titre et de son panneau permanent. Un bouton GPS ouvre un widget repliable ; le sélecteur textuel « Pont n » se trouve au-dessus des onglets et partage sa présentation avec les cabines. Le cadrage réserve uniquement les commandes et le panneau réellement visibles. Le billet reprend la composition du web et partage ses règles de calendrier, avec un état explicite en l’absence de QR officiel. Services, billets et scanner alimentent le même itinéraire. Les actions secondaires et les groupes se déplient. Cette demande de l’utilisateur remplace les anciennes commandes permanentes du premier viewport décrit plus haut.

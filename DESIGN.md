---
name: "Corsica Ferries — Traversée de nuit"
description: "Système web nocturne pour choisir une cabine dans un navire de démonstration interactif."
colors:
  corsica-blue: "#252B6A"
  accent: "#FFED00"
  accent-hover: "#FFF568"
  background: "#101A3A"
  surface: "#1C2850"
  compact-surface: "#182446"
  ink: "#F4F6FC"
  secondary: "#BCC7DF"
  line: "#405076"
  scene-line: "#536080"
  control-line: "#576381"
  rail-line: "#7381A0"
  muted: "#293859"
  danger: "#FFADB9"
  success: "#99E0BC"
typography:
  display:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "40px"
    fontWeight: 750
    lineHeight: 1.08
    letterSpacing: "-1.3px"
  headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "32px"
    fontWeight: 700
    letterSpacing: "-0.5px"
  title:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "28px"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.6px"
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "16px"
    lineHeight: "23px"
  label:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "15px"
    fontWeight: 550
  action:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "20px"
    fontWeight: 700
    lineHeight: 1.3
  price:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
    fontSize: "48px"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "-1.4px"
rounded:
  tag: "10px"
  control: "12px"
  surface: "16px"
  segment: "24px"
  pill: "28px"
  circle: "50%"
spacing:
  compact: "8px"
  related: "12px"
  field: "14px"
  group: "16px"
  surface: "18px"
  page: "20px"
  section: "24px"
  desktop: "36px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.corsica-blue}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "14px 18px"
    width: "100%"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.corsica-blue}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.control}"
    padding: "14px 18px"
  button-icon:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.circle}"
    height: "48px"
    width: "48px"
  selected-cabin-tag:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.corsica-blue}"
    rounded: "{rounded.tag}"
    padding: "12px 14px"
  date-input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "14px"
    width: "100%"
  surface:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "18px"
  view-mode:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "3px"
  view-mode-selected:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.corsica-blue}"
    rounded: "{rounded.segment}"
    padding: "10px 20px"
---

# Design System: Corsica Ferries — Traversée de nuit

## Overview

**Creative North Star: "Traversée de nuit"**

Le navire blanc et jaune émerge d’une mer bleu nuit. L’interface encadre une exploration réelle et interactive : comprendre un pont, situer une cabine, comparer un groupe et confirmer une sélection. Le jaune relie l’action et sa conséquence visible sur le bateau.

La direction a été choisie par Mathieu le 9 décembre 2026 et son implémentation web est documentée le 10 décembre 2026. La silhouette reste volontairement stylisée pour la démonstration ; l’image de concept ne promet ni photoréalisme ni relevé du navire réel. Les formulaires partagent la palette et la typographie, avec une densité plus calme que la scène immersive.

**Key Characteristics:**
- Ambiance nocturne web constante, indépendante du thème système.
- Bateau interactif prioritaire, commandes et résumé regroupés.
- Jaune réservé à l’action, au pont actif et aux cabines sélectionnées.
- Typographie système, prix et identifiants faciles à comparer.
- Données provisoires et niveau de validation visibles.

Les valeurs du frontmatter décrivent le code actuel ; elles remplacent les anciens tokens cibles. Sources : `apps/mobile/src/theme/index.ts`, `apps/mobile/src/theme/web.css`, `apps/mobile/src/features/reservation/night-reservation.css`, complétées par les composants communs. La palette native clair/sombre est conservée et reste hors du périmètre de cette refonte web.

La référence [Traversée de nuit](docs/design/traversee-de-nuit-reference.png), générée avec Image Gen puis choisie par l’utilisateur, reste un concept d’ambiance et de hiérarchie. Ses volumes intérieurs, inscriptions, ponts et accès ne sont pas des données à recopier.

## Colors

Un bleu nuit continu soutient le navire clair ; le jaune Corsica sert de repère actif.

### Primary

- **Jaune Corsica** (`accent`) : action principale, pont actif, étiquettes et marqueur des cabines sélectionnées ; son survol utilise `accent-hover`.
- **Bleu Corsica** (`corsica-blue`) : texte sur jaune, identité et survol des commandes secondaires. Dans la palette web, `primary` du thème est un alias fonctionnel du jaune ; il ne désigne plus le bleu de marque.

### Neutral

- **Mer nocturne** (`background`) : fond global et scène immersive.
- **Bleu de panneau** (`surface`) et **bleu de fiche compacte** (`compact-surface`) : formulaires, conteneurs et résumé inférieur.
- **Blanc de lecture** (`ink`) : titres et informations importantes ; **brume bleue** (`secondary`) : contexte, légendes et métadonnées.
- **Traits de structure** (`line`, `scene-line`, `control-line`, `rail-line`) : séparateurs du parcours, commandes et rail des ponts. Respecter les variantes observées plutôt que les unifier sans contrôle visuel.
- **Bleu atténué** (`muted`) : états désactivés des actions communes.
- **Alerte rosée** (`danger`) et **confirmation menthe** (`success`) : états sémantiques accompagnés de texte ou de symboles ; aucune disponibilité ne dépend de la couleur seule.

**The Le jaune relie Rule.** L’action principale, le pont actif et la sélection du bateau utilisent le même jaune ; les métadonnées restent secondaires.

## Typography

**Display Font / Body Font :** pile système du frontmatter. Les boutons HTML héritent explicitement de cette famille ; ne pas réintroduire la police par défaut du navigateur.

**Character :** une lecture directe, sans police décorative. Les identifiants de cabine et les prix utilisent des chiffres tabulaires lorsqu’ils sont comparés.

- **Display** : accroche de la sélection sur grand écran ; passe à (38 px) entre (1100 px) et (1280 px), puis disparaît dans la composition compacte pour laisser place au bateau.
- **Headline** : titres des pages de parcours communes.
- **Title** : fiche de cabine ou de lieu ; la variante compacte descend à (23 px).
- **Body** : texte courant commun. Les aides de scène utilisent aussi (15 px / 1,5) ou (17 px / 1,6).
- **Label** : modes d’affichage ; les libellés de pont restent plus denses. Les avertissements de démonstration utilisent (11–12 px) : réserver ces tailles aux informations secondaires.
- **Action** : action immersive, ramenée à (16 px) en composition compacte. L’action commune aux formulaires utilise (16 px, graisse 600).
- **Price** : total des cabines sur bureau ; variante compacte (27 px, graisse 750). Toujours distinguer ce total du total traversée et véhicule.

## Layout

Les pages de formulaire partagent une colonne centrée de (840 px maximum) sur le web, avec marges internes de (20 px), espace supérieur de (32 px) et inférieur de (48 px). Les surfaces communes sont espacées, sans imbrication systématique de cartes.

La scène utilise tout l’espace disponible. Son expression propre à la réservation est décrite dans [.impeccable/surfaces/web.md](.impeccable/surfaces/web.md) : résumé gauche et ponts droits à partir de (1100 px), fiche inférieure et choix de pont compact jusqu’à (1099 px). Une variante intermédiaire ajuste les commandes entre (1100 px) et (1280 px) ; les marges se resserrent sous (400 px). Le cadrage tient compte de la largeur et de la hauteur réellement occupée par les panneaux. La variante compacte large commence à (500 px) et conserve une silhouette lisible à (576 × 725).

Le rythme observé combine les pas du frontmatter ; les écarts courts regroupent une information, les écarts de section séparent des décisions. La navigation générale change son espacement à (900 px). Ne pas confondre ce seuil avec celui de la scène.

## Elevation & Depth

La profondeur de l’interface vient des surfaces opaques, des séparateurs et de la superposition au bateau ; les composants extraits ne portent pas de box-shadow. Le panneau modal utilise un voile (`#0A153D66`) et des coins supérieurs arrondis. Aucun flou de fond n’est nécessaire au langage actuel.

Le navire emploie une coque blanche et jaune, des détails bleu Corsica et des fenêtres chaudes émissives. Les fenêtres ne sont pas des lumières dynamiques individuelles. La géométrie est regroupée, les cabines instanciées et le rendu demandé au besoin ; ces choix permettent de garder la scène interactive sans promettre une cadence non mesurée. La mer est un bitmap décoratif discret derrière WebGL, jamais un substitut au navire.

**The La profondeur explique Rule.** Une transition répond à un changement de pont ou de cadrage ; aucune rotation automatique permanente ne remplace l’exploration du passager.

Les transitions de boutons durent (.16 s, ease-out) uniquement sans préférence de réduction des animations. La caméra et les ponts passent immédiatement à leur état cible en mode réduit ; préserver cette voie et les instructions textuelles.

## Shapes

Les commandes principales sont des rectangles doucement arrondis ; les étiquettes de cabine sont légèrement plus serrées. Les conteneurs communs et la fiche compacte ont le rayon `surface`. Les groupes de modes et le rail actif prennent une forme de pilule ; les commandes uniquement iconographiques sont circulaires, regroupées par fonction. Les panneaux modaux ont des coins supérieurs de (28 px). Les séparateurs restent fins ; la hiérarchie repose d’abord sur l’espace et l’alignement.

## Components

### Buttons

Une action principale visible par état : rechercher, proposer, ajouter ou valider. L’action immersive est jaune sur bleu, pleine largeur, de hauteur minimale (60 px) sur bureau et (50 px) en compact. Les actions communes font (52 px minimum). Les commandes iconographiques, tags et modes principaux de la scène font au moins (48 px). Ce constat ne s’étend pas à tous les liens secondaires : « Modifier la proposition » reste à (36 px) en compact et constitue un point résiduel à améliorer.

Le secondaire utilise une surface bleue bordée ; son survol devient bleu Corsica. Les boutons de scène désactivés ont une opacité (.4), les actions communes utilisent `muted`. Le focus global est un contour jaune de (2 px), décalé de (3 px), ou (4 px) dans la scène. Les noms accessibles restent obligatoires pour les icônes.

### Chips

Les étiquettes jaunes affichent les vrais identifiants sélectionnés et ouvrent leur fiche. Elles n’ajoutent pas silencieusement une cabine. Leur typographie tabulaire permet de relier résumé, bateau et réservation ; le rayon `tag` ne devient pas celui de tous les contrôles.

### Cards / Containers

Les surfaces communes utilisent `surface`, le rayon `surface`, le padding `surface` et un espacement interne (12 px), sans ombre. La fiche de scène compacte utilise `compact-surface` et défile dans sa hauteur disponible. Préserver une zone exploitable pour le bateau ; mesurer la fiche plutôt que figer la caméra après un changement de contenu.

### Inputs / Fields

Le champ de date web est sombre, bordé avec `line`, arrondi avec `control`, de hauteur minimale (52 px), avec texte (17 px) et padding `field`. Les lignes de choix communes sont plus hautes (84 px minimum), avec libellé secondaire, valeur lisible et chevron. Le focus est visible ; les erreurs réseau et champs indisponibles ont un message explicite.

### Navigation

La navigation du parcours est sur fond `surface`, avec séparateur inférieur ; le lien actif est jaune et plus gras. Elle revient à la ligne quand nécessaire. La navigation immersive regroupe retour, identité, traversée et « À bord ». Sur téléphone, le contexte se compacte et le nom du navire cède de la place aux commandes. Les vues 3D, Plan et Liste forment un seul groupe, avec état `aria-pressed` visible.

### Navire et sélection

La scène reste une vraie vue 3D stylisée, avec Vue 3D, Plan et liste alternative. Le choix d’un pont découvre son intérieur et accompagne le cadrage. Consulter une cabine puis l’ajouter sont deux actions distinctes. Les propositions de groupe restent modifiables ; un marqueur jaune de taille stable à l’écran porte les identifiants sélectionnés sur le pont actif. Le résumé affiche pont, couchages et total. Les services apparaissent au zoom utile sans recouvrir les cabines.

Conserver glisser pour déplacer, molette autour du pointeur pour zoomer, clic droit ou Maj + glisser pour tourner ; flèches, plus/moins et recentrage au clavier. Le modèle tactile prévu reste déplacement à un doigt et zoom/rotation à deux doigts ; sa qualité sur appareil réel reste à vérifier.

### Données officielles et guidage — contraintes à préserver

**Les plans officiels attendus de l’organisateur ne sont pas encore disponibles.** L’interface, l’ambiance, les états de chargement, erreur, indisponibilité et absence de proposition peuvent être travaillés sur les données de démonstration. La disposition réelle et les itinéraires ne sont pas validés. Les PDF publics et le catalogue existants restent des supports provisoires avec provenance ; la maquette ne confirme aucun navire précis.

À réception des plans : identifier navire, version, orientation et numérotation ; relever contours, cabines, portes, couloirs, escaliers, ascenseurs, services et sorties ; vérifier passages autorisés et correspondances entre ponts ; remplacer les données, puis recalculer propositions proches et itinéraires ; comparer visuellement plusieurs cabines et trajets au plan fourni. Confirmer séparément capacités, équipements, prix et accessibilité auprès de l’organisateur.

Les données décrivent navire, ponts, contours, cabines, lieux et graphe des passages ; la scène les lit. Préserver la correspondance entre identifiant de cabine, réservation et nœud de porte. Distinguer données fictives et informations confirmées, et conserver leurs sources.

Dans le parcours de check-in, le nombre exact de cabines et les disponibilités viennent du dossier fourni par l’API ; conserver ce quota visible sur mobile et dans les propositions. L’interface ne propose aucun paiement ni changement du nombre réservé. Le détail du contrat est dans [docs/INTEGRATION.md](docs/INTEGRATION.md).

La validation est une démonstration : elle ne bloque pas une cabine et ne remplace pas une confirmation commerciale. Le guidage part d’un repère choisi manuellement ou identifié par un lien fixe ; le scanner QR et la localisation automatique restent reportés. Un trajet calculé sur le graphe provisoire n’est ni un guidage de sécurité ni un itinéraire d’évacuation validé. Conserver une alternative sans escalier et une demande d’assistance si aucun trajet compatible n’existe.

## Do's and Don'ts

### Do:
- Do conserver une scène 3D interactive et une liste alternative utilisable sans manipulation du bateau.
- Do distinguer consulter une cabine, l’ajouter et valider la sélection.
- Do maintenir le focus visible, les commandes nommées, les états textuels et les instructions de guidage écrites.
- Do respecter la réduction des animations et le rendu à la demande.
- Do garder la provenance des plans, des données fictives et des images ; signaler « Plan de démonstration — disposition à confirmer ».
- Do remplacer les données provisoires à réception des plans officiels sans enfouir les positions du navire dans les composants.

### Don't:
- Don’t présenter la géométrie, les 738 cabines ou les dix ponts de démonstration comme un inventaire officiel confirmé.
- Don’t déduire d’un plan seul une capacité, un équipement, un tarif, une accessibilité ou un passage autorisé.
- Don’t transformer la maquette de concept en image de fond du bateau : le navire du produit reste interactif.
- Don’t annoncer une réservation commerciale, un paiement, un billet officiel ou un itinéraire de sécurité validé.
- Don’t présenter un lien de repère comme un suivi automatique : aucun scanner QR ni localisation continue n’est implémenté.
- Don’t étendre cette refonte aux applications natives ni remplacer leurs conventions de plateforme.
- Don’t annoncer une fluidité ou une accessibilité validée sur des appareils et technologies non testés.

# Idées et suivi du projet Corsica Ferries

État au **10 décembre 2026**. Ce document rassemble les fonctionnalités de notre prototype, les idées discutées ensemble et celles présentes dans le ZIP concurrent.

## Comparaison de nos idées et de leurs idées

Cette partie compare **les intentions produit, indépendamment du code réalisé**. La partie suivante décrit séparément l’avancement. Une idée peut être intéressante même si elle n’est pas encore développée.

Sources : nos pistes historiques dans [CONCEPT-ET-IDEES.md](../docs/CONCEPT-ET-IDEES.md), nos échanges récents et leur `app/SPEC.md`. Nos notes historiques précèdent le brief détaillé : les pistes de vente, de prix ou de paiement doivent désormais respecter le périmètre du check-in. Les mentions « davantage développé chez nous » ou « davantage mis en avant chez eux » décrivent ces documents, pas une exclusivité ni une invention revendiquée.

### Les différences de conception

| Idée | Notre réflexion | Leur réflexion | Avis sur l’idée |
| --- | --- | --- | --- |
| Promesse principale | À l’origine : voyager proches, être guidé et obtenir de l’aide ; le garage a rejoint nos échanges récents. | Dès leur SPEC : voiture → cabine → voiture comme parcours principal. | Leur promesse est plus concentrée et immédiatement racontable ; notre réflexion couvre davantage de situations. |
| Choix visuel de cabine | Comprendre l’emplacement, les équipements et les compromis ; permettre une aide au choix. | Situer sa cabine, les services et les accès au check-in. | Socle commun du défi. La valeur vient de la clarté et du respect de la catégorie déjà payée. |
| Voyager ensemble | Proposer plusieurs cabines proches, expliquer les compromis et mesurer la proximité par les passages praticables. | La famille est le persona principal, mais aucune recherche de groupes de cabines proches n’est explicitement détaillée. | Piste davantage développée chez nous, avec un bénéfice familial concret. |
| Rapprocher des réservations séparées | Associer les dossiers de proches et proposer un rapprochement soumis à validation. | Pas explicitement décrit dans les documents examinés. | Différenciation possible, mais plus complexe : autorisations et contraintes commerciales à respecter. |
| Garage et retour à la voiture | Idée retenue dans nos échanges récents ; elle complète le choix et le guidage. | Fonctionnalité principale, avec repère de stationnement et retour proposé avant l’arrivée. | Une bonne continuité du voyage ; il s’agit maintenant d’une idée commune, pas d’une différence entre les projets. |
| QR codes pour se recaler | Points fixes, choix manuel possible, distinction entre position confirmée et suivi continu. | Réutilisation des QR codes existants pour recalculer le parcours. | Même approche de base. Le scan ne doit pas être présenté comme un suivi permanent. |
| Navire par pont et lieux à bord | Vue 3D inclinée, plan, liste et fiches des lieux ; identité « Traversée de nuit ». | Vue isométrique minimaliste, orientée vers la découverte des lieux et le trajet. | Idée commune. Notre direction visuelle est plus affirmée ; leur intention insiste davantage sur la sobriété. Cela ne permet pas de classer l’ergonomie sans comparer les usages. |
| Guidage après un obstacle | Incident déclaré par l’équipage, recalcul et maintien des besoins sans escalier. | Guidage et mode PMR prévus ; réaction aux incidents non explicitement détaillée dans leur SPEC. | Piste davantage développée chez nous : elle montre ce qui se passe quand le parcours idéal devient impossible. |
| Arrivée coordonnée avec l’équipage | Signaler sa présence, regrouper les demandes par zone et informer le passager de leur prise en charge. | Réutiliser les fonctions existantes, notamment l’accès aux cabines ; coordination des tournées non détaillée. | Bénéfice possible pour les passagers et l’équipage, à confirmer selon les pratiques d’ouverture et le réseau disponible. |
| Accessibilité au-delà des escaliers | Alternatives à la carte, texte, audio, demandes sans parole et assistance ; plusieurs pistes restent exploratoires. | Mode PMR et cheminements par ascenseurs principalement mis en avant. | Notre réflexion est plus large sur ce point, mais une démonstration limitée et crédible vaut mieux qu’une promesse universelle. |
| « Je suis perdu » | Repartir d’un repère connu, recalculer et éventuellement transmettre une demande d’aide située. | Recalage par QR codes pendant le trajet. | Objectif proche ; notre piste prévoit davantage la sortie d’erreur et l’assistance. |
| Repères visuels réels | Montrer des photos d’intersections ou de sorties d’ascenseur pour aider à reconnaître le chemin. | Réutiliser les couleurs, pictogrammes et repères du garage et des escaliers. | Approches complémentaires, dépendantes de références à jour du navire ciblé. |
| Fonctionnement hors connexion | Préchargement envisagé dans nos notes et discussion des actions nécessitant une connexion. | Principe central « hors ligne d’abord » dans leur architecture proposée. | Leur priorité est plus explicite. Pour le parcours à bord, elle devrait aussi structurer notre proposition. |
| Un format de données par navire | Modèle de plan et graphe séparés du rendu, avec remplacement futur des données de démonstration. | « Un navire = un fichier », au même format pour la flotte. | Même objectif de réutilisation. La géométrie doit rester séparée des horaires, disponibilités et incidents variables. |
| Configuration détaillée de cabine | Explorer couchages, lit bébé, équipements et besoins du groupe. | Type, capacité, PMR, animaux et serrure connectée dans les exemples métier. | Notre piste va plus loin dans le détail ; leur proposition se concentre sur les attributs du dossier. Les données disponibles doivent fixer la limite. |
| Assistant IA facultatif pour le passager | Nouvelle idée : comprendre une demande et orienter vers nos fonctions de repérage, de scan et de guidage. | Aucun assistant conversationnel destiné aux passagers n’est explicitement décrit dans le ZIP. | Piste supplémentaire pour rendre nos solutions plus faciles à utiliser ; elle n’est pas encore développée et ne doit pas devenir obligatoire. |

### Ce qu’ils apportent à notre réflexion

- **Un scénario central facile à comprendre :** arriver avec ses bagages, trouver sa cabine, puis retrouver sa voiture.
- **Une priorité plus forte au hors connexion :** le parcours essentiel doit rester consultable après son chargement.
- **Une approche d’intégration centrée sur l’existant :** réutiliser le dossier, les repères et les fonctions de la compagnie plutôt que demander des saisies inutiles.
- **Des précisions métier à confirmer :** catégorie déjà payée, navire ciblé et format des données locales.

### Ce que notre réflexion apporte en plus

- **Voyager ensemble :** choisir plusieurs cabines proches selon les chemins réels et expliquer la proposition.
- **Gérer une perturbation :** recalculer un trajet quand un passage devient indisponible, sans abandonner les besoins du passager.
- **Prévoir l’assistance et l’arrivée :** aider le passager quand le guidage seul ne suffit pas et coordonner les demandes côté équipage.
- **Offrir plusieurs façons de comprendre le parcours :** liste, texte, repères visuels et autres modalités à explorer selon les besoins.

### Avis et choix conseillé

Leur proposition est **plus concentrée sur un scénario quotidien**. Notre ensemble d’idées est **plus large sur les groupes, les incidents et l’assistance**, avec un risque de dispersion pendant le hackathon.

Je conserverais le trio commun **garage ↔ cabine, découverte des lieux, choix au check-in**, en mettant le hors connexion dans le socle. Pour nous différencier, je privilégierais **Voyager ensemble** et un moment de démonstration où **un incident modifie réellement le trajet sans escalier**. La coordination d’ouverture avec l’équipage resterait secondaire tant que son utilité sur le navire cible n’est pas confirmée.

Les menus, vues depuis le hublot et extensions de réservation restent des bonus. Aucune de ces comparaisons ne prouve l’originalité d’une idée par rapport à tout le marché.

## Où en sont les deux projets ?

**Notre projet :** un prototype web fonctionnel avec un design réalisé, une API, une base de données et un parcours de sélection puis de guidage. Les données restent schématiques ; le garage, le hors connexion complet et l’intégration réelle sont à terminer.

**Leur projet, dans le ZIP fourni :** un dossier de préparation comprenant une spécification, des recherches, des notes de briefing, un exemple JSON et un contrat d’API. Les dossiers `app/front`, `app/back` et `app/design` contiennent uniquement des README d’attente. Aucune application implémentée ni aucun test applicatif n’est présent dans cette version de l’archive.

**Périmètre de la comparaison :** nous décrivons uniquement ce qui est observable dans notre dépôt et dans le ZIP examiné. Leur équipe peut avoir avancé depuis ou disposer de code ailleurs ; nous ne l’avons pas vérifié. Aucun pourcentage global d’avancement n’est attribué.

### Comparatif côte à côte

Dans ce tableau, **☑ = réalisé pour le livrable nommé**, **☐ = non réalisé ou non démontré**, **partiel = une partie existe**. Une spécification cochée ne signifie pas que la fonctionnalité correspondante fonctionne.

| Fonctionnalité ou livrable | Notre projet | Leur projet dans le ZIP | Note |
| --- | --- | --- | --- |
| Définition du problème et scénarios d’usage | ☑ Documents et scénarios rédigés | ☑ Spécification et persona rédigés | Plusieurs éléments de leur spécification restent « à confirmer ». |
| Recherche documentaire sur l’existant | ☑ Recherche et sources présentes | ☑ Dossier détaillé sur l’application, la marque et les usages | Leurs notes de mentor apportent des précisions supplémentaires à confirmer. |
| Contrat d’API documenté | ☑ Contrat de notre mock | ☑ Contrat et exemple JSON | Les deux formats diffèrent ; le format réellement attendu reste à confirmer. |
| Frontend utilisable | ☑ Prototype web existant | ☐ Aucun code frontend présent | Leur dossier `front` contient un README d’attente. |
| Backend et base de données | ☑ Fastify et PostgreSQL | ☐ Aucun serveur implémenté présent | Leur contrat ne constitue pas une API exécutable. |
| Design appliqué à l’interface | ☑ « Traversée de nuit » | ☐ Références et intention visuelle seulement | Aucune maquette ou interface propre à leur application n’est livrée dans le ZIP. |
| Vue du navire par pont | ☑ 3D inclinée, mode plan et liste | ☐ Vue isométrique prévue dans la spécification | Nos positions et volumes restent schématiques. |
| Lieux et services à bord | ☑ Catalogue, fiches et accès au guidage | ☐ Lieux prévus dans la spécification | Les plans et positions officiels restent à intégrer chez nous. |
| Choix manuel des cabines | ☑ Sur le bateau ou dans une liste | ☐ Parcours décrit, non implémenté | Notre choix fonctionne sur les données du mock. |
| Nombre exact de cabines et disponibilités | ☑ Fournis et contrôlés côté serveur | ☐ Prévus dans le contrat d’API | Chez eux, l’exemple décrit le comportement mais aucun serveur ne l’exécute. |
| Propositions de cabines proches | ☑ Calculées sur le graphe de démonstration | ☐ Aucun algorithme livré | Nos recommandations ne constituent pas une optimisation sur des plans réels. |
| Restriction à la catégorie déjà payée | ☐ À compléter | ☐ À implémenter ; règle notée dans le briefing | C’est un écart métier de notre prototype actuel. |
| Cabines autorisant les animaux | ☐ Attribut et règle à ajouter au modèle opérationnel | ☐ Attribut présent dans l’exemple JSON seulement | Notre zone chien fictive ne remplace pas l’information sur les cabines. |
| Guidage vers une cabine ou un service | ☑ Trajets et instructions sur un graphe schématique | ☐ Guidage prévu dans la spécification | Pas de parcours réel à bord validé dans les éléments examinés. |
| Trajet sans escalier et incidents | ☑ Calcul et recalcul simulés | ☐ Mode PMR annoncé, non implémenté | Notre option ne certifie pas l’accessibilité physique du navire. |
| Garage → cabine → voiture | ☐ Le garage et le parcours complet manquent | ☐ Fonctionnalité principale prévue | Idée commune ; aucune version complète observée dans les deux projets. |
| Mémorisation de la zone de garage | ☐ À faire | ☐ Prévue, non implémentée | À associer à la traversée, pas seulement au navire. |
| Lecture des QR codes et recalage | ☐ Pas de scanner ; un départ par lien fixe existe | ☐ Prévue, non implémentée | Leur recherche porte sur les QR codes existants de la compagnie. |
| Fonctionnement hors connexion complet | ☐ Partiel : cache d’état seulement | ☐ Principe d’architecture documenté | Aucun parcours complet hors connexion démontré dans les éléments examinés. |
| Import des données de plan | ☑ Importateur du format intermédiaire interne | ☐ Références et ressources annoncées, sans importateur | Notre adaptateur aux fichiers officiels reste à écrire. |
| Plans officiels intégrés | ☐ Aucun plan officiel du défi intégré | ☐ Aucun CSV ou SVG officiel du défi livré | Le CSV présent dans leurs références concerne les crédits des photos. |
| Page hôte et retour des numéros | ☑ Démonstration HTML avec iframe | ☐ Intégration décrite dans les documents | Notre démonstration HTML ne prouve pas l’intégration GWT. |
| Véritable hôte GWT testé | ☐ À faire | ☐ Aucun projet ou test GWT présent | Aucun des deux dossiers ne démontre cette étape. |
| WebView cible testée | ☐ Point d’entrée et pont préparés, conteneur non testé | ☐ Usage WebView documenté | L’application officielle n’a pas été utilisée pour valider notre module. |
| Tests automatisés | ☑ 32 tests réussis lors de la dernière validation enregistrée | ☐ Aucun test applicatif présent | Tests non relancés pour la rédaction de cette note. |
| Démonstration client | ☑ Parcours sélection → retour au dossier → guidage vérifié | ☐ Scénario annoncé, encore à écrire dans leur SPEC | Notre parcours garage complet et une répétition chronométrée restent à faire. |
| Tableau de bord équipage | ☑ Démonstration existante | ☐ Aucun écran implémenté présent | Chez nous : incidents et demandes simulés, sans ouverture Salto réelle. |

### Ce qui manque en priorité chez nous

- [ ] Confirmer le navire cible et récupérer les plans exploitables du défi.
- [ ] Appliquer les règles de catégorie déjà payée et d’acceptation des animaux.
- [ ] Ajouter le garage, la mémoire de stationnement et le trajet de retour.
- [ ] Faire fonctionner ce parcours hors connexion après chargement.
- [ ] Démontrer l’intégration dans un hôte GWT et une WebView représentative.

### Leur avancement observable

Ces cases concernent **leur projet**, à la différence des listes détaillées des sections suivantes, qui suivent le nôtre.

- [x] Rédiger la spécification et identifier les trois fonctionnalités principales.
- [x] Décrire un persona et les difficultés du parcours à bord.
- [x] Rassembler des recherches sur l’existant, la marque et les références visuelles.
- [x] Consigner des notes attribuées au briefing du mentor.
- [x] Décrire un contrat d’API et fournir des exemples JSON fictifs.
- [x] Inclure une vidéo de référence du check-in actuel. **Note :** ce n’est pas une démonstration de leur prototype.
- [ ] Fournir un frontend implémenté dans l’archive examinée.
- [ ] Fournir un backend et une base de données implémentés dans l’archive.
- [ ] Réaliser les fonctionnalités annoncées et produire des tests applicatifs visibles.
- [ ] Fournir une interface ou des maquettes permettant une comparaison visuelle de leurs propres écrans.
- [ ] Démontrer le parcours client complet, le hors connexion et l’intégration GWT/WebView.

**Lecture de l’écart :** notre avance observable porte sur la réalisation et les vérifications. Leur point fort visible est la préparation documentaire, notamment les précisions métier. Leur ZIP ne permet pas de comparer les performances, la fluidité ou l’ergonomie d’une application fonctionnelle.

## Comment lire les cases

- Dans les sections 1 à 8 ci-dessous, `[x]` signifie réalisé **dans notre projet**, avec les limites précisées dans la note.
- `[ ]` : à faire, partiel ou à confirmer. Une idée écrite dans un document concurrent n’est pas considérée comme réalisée.
- **P1** : conformité métier et parcours essentiel ; **P2** : amélioration du parcours ; **Bonus** : après le socle.

Les données actuelles du Mega Regina, les caractéristiques commerciales et les itinéraires restent de démonstration. Une case cochée ne signifie pas que la fonctionnalité est connectée aux systèmes officiels ou validée à bord.

## 1. Garage → cabine → voiture

**Idée commune à notre réflexion et à la spécification concurrente.** Fonctionnalité principale envisagée pour la démonstration ; le parcours complet n’est pas encore réalisé.

- [x] Rejoindre une cabine depuis un repère choisi manuellement. **Note :** calcul sur le graphe schématique du prototype.
- [x] Identifier un départ par un lien contenant un repère connu. **Note :** cela prépare un lien de localisation ; ce n’est pas un scanner QR.
- [x] Afficher des instructions écrites et les plans des ponts traversés.
- [x] Proposer un trajet sans escalier et recalculer selon les incidents d’ascenseur simulés. **Note :** l’accessibilité physique réelle n’est pas validée.
- [x] Signaler l’absence de trajet compatible plutôt que proposer silencieusement des escaliers.
- [ ] **P1 — Ajouter les zones de garage au plan et au graphe.** Utiliser les repères officiels du navire ciblé, sans inventer leur emplacement.
- [ ] **P1 — Choisir manuellement sa zone de garage.** Exemple illustratif : « Poisson 4 · pont 3 ».
- [ ] **P1 — Mémoriser cette zone pour la traversée.** L’aller et le retour doivent avoir des mémoires distinctes.
- [ ] **P1 — Réaliser le trajet complet garage → cabine et le retour vers la zone de stationnement.** Une zone ne donne pas la place exacte de la voiture.
- [ ] **P1 — Conserver hors connexion le plan, la zone et les instructions déjà chargés.** Le cache actuel ne couvre pas ce parcours complet.
- [ ] **P2 — Scanner les QR codes existants et recalculer depuis le repère identifié.** Vérifier leur contenu et leur compatibilité avec la compagnie.
- [ ] **P2 — Proposer « Retrouver ma voiture » à l’approche du débarquement.** Respecter les annonces d’ouverture du garage ; ne pas déclencher le guidage sur la seule heure du matin.
- [ ] **P2 — Utiliser les couleurs et noms réels des escaliers.** Les instructions détaillées, comme le comptage des portes, nécessitent des données vérifiées.

**Note produit :** le scan donne une position à un instant donné. Aucun suivi continu du passager n’est actuellement réalisé.

## 2. Explorer le navire et trouver les services

**Idée commune.** Notre interface existe déjà ; les emplacements officiels restent à intégrer.

- [x] Conserver le design « Traversée de nuit » et les couleurs Corsica Ferries.
- [x] Explorer le bateau en vue 3D inclinée, changer de pont et passer au mode plan.
- [x] Choisir également depuis une liste, sans manipuler la 3D.
- [x] Afficher les restaurants, salons, réception, boutique, espace enfants et repères d’accès du catalogue de démonstration.
- [x] Toucher un lieu pour afficher sa fiche et le situer sur le bateau.
- [x] Lancer un itinéraire vers une cabine ou un service. **Note :** les sorties d’évacuation sont exclues de ce guidage.
- [x] Afficher une zone chien explicitement marquée comme fictive.
- [x] Adapter la présentation au bureau et au téléphone. **Note :** vérifications réalisées dans le navigateur, avec format mobile émulé.
- [ ] **P1 — Remplacer les positions schématiques par les lieux et accès du navire réellement demandé.** Confirmer notamment les espaces réservés aux animaux.
- [ ] **P1 — Vérifier les passages accessibles avec les données officielles.** « Sans escalier » ne suffit pas à certifier un itinéraire PMR.
- [ ] **P2 — Permettre le départ direct depuis la cabine du dossier hôte.** Le guidage existe ; la récupération réelle de cette information reste à brancher.
- [ ] **P2 — Afficher les horaires lorsqu’ils sont fournis et actualisables.** Ne pas inventer d’horaires.
- [ ] **P2 — Vérifier la fluidité sur un iPhone 14 physique, dans Safari et dans la WebView cible.**

## 3. Choisir les numéros de cabines au check-in

**Volet essentiel du défi.** Le passager choisit des emplacements pour une prestation déjà réservée.

- [x] Ouvrir un dossier existant fourni par une API simulée.
- [x] Fournir le nombre exact de cabines à choisir et la liste autorisée depuis le serveur.
- [x] Sélectionner les cabines manuellement sur le bateau ou dans la liste.
- [x] Proposer des cabines proches sur un même pont, avec des raisons affichées.
- [x] Contrôler côté serveur le quota, les doublons, la disponibilité, la capacité et le besoin d’au moins une cabine adaptée.
- [x] Vérifier le groupe du dossier et son expiration.
- [x] Renvoyer les numéros choisis au dossier de démonstration. **Note :** la sélection ne réserve ni ne bloque les cabines.
- [ ] **P1 — Restreindre les choix à la catégorie commerciale déjà payée.** Les notes concurrentes attribuent cette règle au mentor ; notre modèle ne la représente pas encore complètement.
- [ ] **P1 — Recentrer les prix et le budget sur le contexte de check-in.** Le prototype montre encore des montants fictifs ; un changement d’emplacement ne doit pas être présenté comme un nouvel achat.
- [ ] **P1 — Ajouter l’attribut « animaux acceptés » aux cabines et aux règles du dossier.** La zone chien du plan ne remplace pas cette information.
- [ ] **P1 — Confirmer les éventuelles cabines attribuées par défaut et la manière de modifier une sélection existante.** Mentionnées dans les notes sur la vidéo du check-in.
- [ ] **P2 — Indiquer la compatibilité avec une clé mobile lorsqu’elle est connue.** Le champ d’import `phoneKey` peut rester inconnu ; aucune ouverture physique n’est implémentée.
- [ ] **P2 — Recommander selon la proximité d’un service ou d’un ascenseur validé.**
- [ ] **À confirmer — Recommander selon la proximité du garage au check-in.** Possible seulement si la zone est connue avant l’embarquement.
- [ ] **À confirmer — Proposer un critère « calme » ou « loin des moteurs ».** Nécessite des informations fiables ; la position seule ne prouve pas le niveau de bruit.

## 4. Données et intégration à l’existant

- [x] Disposer d’un prototype web, d’une API REST Fastify et de PostgreSQL.
- [x] Exposer le plan structuré de démonstration et le calcul d’itinéraire par API.
- [x] Décrire un modèle intermédiaire de plan par navire : ponts, cabines, lieux, nœuds et liaisons.
- [x] Importer et vérifier des CSV au format intermédiaire interne. **Note :** l’exemple est synthétique et l’import ne remplace pas automatiquement le bateau affiché.
- [x] Conserver les équipements inconnus comme inconnus, notamment la clé mobile.
- [x] Démontrer l’ouverture du module dans une page HTML indépendante et le retour des numéros par iframe et messages vérifiés.
- [x] Préparer un point d’entrée web et un adaptateur de pont pour une WebView.
- [x] Documenter le périmètre, le contrat d’intégration et les limites du prototype.
- [ ] **P1 — Confirmer le navire ciblé.** Le ZIP concurrent mentionne le **Mega Serena** dans ses notes de mentor ; notre démonstration utilise le **Mega Regina**.
- [ ] **P1 — Obtenir et examiner les plans officiels et leur légende.** Le sujet mentionne des CSV ; les notes concurrentes annoncent aussi un SVG. Leur disponibilité et leur rôle restent à confirmer.
- [ ] **P1 — Écrire l’adaptateur au format réellement fourni, puis brancher et vérifier les données.**
- [ ] **P1 — Confirmer le contrat d’API attendu.** Le ZIP contient un exemple avec type, capacité, animaux acceptés et serrure connectée ; ce format n’est pas encore notre contrat.
- [ ] **P1 — Démontrer l’échange dans un véritable hôte GWT.** La page HTML actuelle ne constitue pas cette preuve.
- [ ] **P1 — Tester dans la WebView de l’application cible ou dans un conteneur représentatif.**
- [ ] **P1 — Définir le transfert du dossier et des données locales depuis l’application hôte.** Les sessions actuelles sont celles du mock.
- [ ] **P2 — Généraliser le rendu et le catalogue à un autre navire.** Le modèle d’import est générique ; le rendu actuel reste spécialisé.
- [ ] **À confirmer — Priorité de l’extension à la flotte.** Le dossier écrit la cite comme critère ; les notes concurrentes indiquent qu’un seul navire suffit au prototype.

## 5. Idées et points forts repérés chez la concurrence

Ces cases indiquent leur réalisation **dans notre projet**, pas dans le leur. Dans le ZIP examiné, les dossiers front, back et design ne contiennent que des README d’attente.

- [x] Partir d’un dossier existant et fournir le nombre de cabines depuis l’API. **Origine :** sujet officiel, également présent dans leur contrat.
- [x] Associer une représentation du navire à un parcours vers les services. **Origine :** idée commune ; notre version utilise encore un plan schématique.
- [ ] Relier les briques existantes en un parcours continu **voiture → cabine → voiture**. **Note :** leur proposition centrale ; le garage manque chez nous.
- [ ] Faire du **hors connexion** une condition de réussite du parcours principal. **Note :** principe documenté chez eux, pas de réalisation visible dans le ZIP.
- [ ] Reprendre les repères réels de garage, couleurs et animaux après validation sur le navire ciblé. **Note :** leurs références concernent notamment le Mega Victoria ; ne pas les transposer automatiquement.
- [ ] Compléter notre modèle avec la catégorie payée, l’acceptation des animaux et la compatibilité de serrure. **Note :** précision utile de leur dossier métier et de leur exemple d’API.
- [ ] Préparer un scénario oral court montrant toute la continuité du voyage. **Note :** notre scénario de cinq minutes est écrit ; une répétition chronométrée reste à faire.
- [ ] Compléter la recherche terrain à partir de la vidéo du check-in et des réponses des coaches. **Note :** distinguer constat, hypothèse et information confirmée.

**Limite de leur dossier :** un numéro de cabine identifie une destination, mais ne suffit pas à calculer un chemin. Les portes, couloirs et connexions doivent être décrits dans les données.

## 6. Nouvelle idée : un assistant IA facultatif à bord

**Statut : idée à explorer, non développée. Origine : proposition de Mathieu.**

### Intention

Aider les passagers qui le souhaitent à utiliser nos solutions sans devoir connaître les menus de l’application. Une personne peut poser une question simplement : « Comment je me repère dans le bateau ? », « Comment rejoindre ma cabine ? » ou « Où est ma voiture ? ».

L’assistant explique la prochaine étape et propose l’action utile : scanner un repère, choisir son départ manuellement, ouvrir un lieu sur le plan ou afficher un itinéraire. Il s’appuie sur nos données et nos fonctions ; il ne remplace pas le moteur de calcul des trajets.

### Exemple principal : « Comment je me repère dans le bateau ? »

1. Le passager ouvre volontairement l’assistant et pose sa question.
2. L’assistant répond, par exemple : « Vous pouvez scanner un QR code de repérage à proximité pour identifier votre emplacement. Sinon, choisissez un lieu que vous reconnaissez. »
3. Il propose les boutons **« Scanner un QR code »** et **« Choisir mon point de départ »**.
4. Le passager effectue le scan ; le repère connu permet d’identifier le pont et le point de départ. L’assistant ne scanne pas à sa place et ne connaît pas sa position avant cette étape.
5. L’assistant demande la destination si elle n’est pas déjà connue : cabine du dossier, restaurant, réception ou autre lieu.
6. Notre moteur calcule le trajet et l’assistant le présente avec des instructions courtes, le plan et les options pertinentes, notamment **« Sans escalier »**.

**Note :** cet exemple décrit le fonctionnement souhaité. Le scanner QR reste à développer et son articulation avec les QR codes existants doit être vérifiée.

### Autres demandes possibles

| Demande du passager | Aide proposée par l’assistant | Solution utilisée ou dépendance |
| --- | --- | --- |
| « Je veux rejoindre ma cabine. » | Retrouver la cabine du dossier, demander un repère de départ si nécessaire, puis ouvrir le trajet. | Dossier passager, départ identifié et moteur de guidage. |
| « Je suis perdu. » | Proposer de scanner un nouveau repère ou de choisir un lieu connu, puis recalculer. | Dernier point confirmé ; aucun suivi continu supposé. |
| « Je cherche un restaurant. » | Présenter les lieux connus et proposer un chemin vers celui choisi. | Catalogue des lieux et itinéraires. Les horaires ne sont indiqués que s’ils sont disponibles. |
| « Je ne peux pas prendre les escaliers. » | Activer le trajet sans escalier et recalculer ; proposer une assistance si aucun trajet compatible n’existe. | Contraintes de circulation et disponibilité des accès. |
| « Où est ma voiture ? » | Rappeler la zone mémorisée pour cette traversée et proposer le trajet de retour, dans le respect des consignes d’accès au garage. | Mémoire de stationnement et parcours garage, encore à développer. |
| « Nous voulons deux cabines proches. » | Ouvrir les propositions de cabines proches correspondant au nombre et aux règles du dossier. | Fonction Voyager ensemble ; le passager conserve la validation du choix. |

### Éléments à concevoir

- [ ] Proposer un accès facultatif à l’assistant, sans imposer une conversation pour utiliser le plan ou le guidage.
- [ ] Comprendre les demandes courantes et proposer aussi des questions prédéfinies faciles à toucher.
- [ ] Relier les réponses aux actions réelles de l’application : repère, scanner, plan, destination et itinéraire.
- [ ] Utiliser les résultats du moteur de trajet et les données du navire pour répondre, sans inventer de passage, d’horaire ou de position.
- [ ] Expliquer ce qui manque lorsqu’un repère n’est pas reconnu ou qu’une information est inconnue.
- [ ] Respecter les besoins du passager, avec des réponses textuelles lisibles et des commandes accessibles. La voix peut être étudiée en complément.
- [ ] Définir le fonctionnement avec ou sans réseau. Si l’IA dépend d’un service en ligne, conserver hors connexion les actions essentielles et une aide guidée locale ; ne pas promettre une IA hors ligne sans l’avoir réalisée.
- [ ] Tester si l’assistant aide réellement à accomplir une tâche plus simplement que les commandes directes.

**Priorité proposée : P2, après stabilisation du parcours essentiel.** L’assistant facilite l’accès à nos solutions ; la qualité des plans, des itinéraires et de la mémorisation du garage reste la base de son utilité.

## 7. Bonus après le parcours essentiel

- [x] Disposer d’un tableau de bord équipage de démonstration. **Note :** incidents et demandes d’ouverture simulés ; aucune liaison opérationnelle ou Salto.
- [ ] Afficher les menus des restaurants à partir de données fournies.
- [ ] Signaler une différence de prestations entre l’aller et le retour, par exemple une cabine présente sur un seul trajet.
- [ ] Proposer un aperçu depuis le hublot si des visuels fiables correspondant à la cabine existent.
- [ ] Ajouter des notifications avant l’arrivée, si le conteneur hôte fournit ce mécanisme. **Note :** une carte dans l’application ne constitue pas une notification en arrière-plan.

## 8. Priorités proposées

1. Confirmer le navire, les plans et les règles de catégorie déjà payée.
2. Mettre la sélection de cabine en conformité avec ces données métier.
3. Ajouter le garage, sa mémorisation par traversée et le parcours de retour.
4. Rendre ce parcours consultable hors connexion après chargement.
5. Prouver l’intégration GWT et WebView, puis répéter la démonstration.
6. Explorer l’assistant IA facultatif comme aide à l’utilisation des fonctions déjà fiables.
7. Traiter les bonus seulement après ces étapes.

## Références et validation

- [État du prototype web](../docs/ETAT-WEB.md)
- [Conformité au sujet et scénario de démonstration](../docs/CONFORMITE-DU-SUJET.md)
- [Contrat d’intégration](../docs/INTEGRATION.md)
- [Préparation de l’import CSV](../docs/plans/IMPORT-CSV.md)
- [Design actuel](../DESIGN.md)
- Concurrence : archive `hackathon2k26.zip`, notamment `app/SPEC.md`, `app/docs/briefing-mentor.md`, `app/docs/contrat-api.md` et `app/docs/recherche/`.

Dernière validation enregistrée du prototype : **15 tests du domaine et de l’import, 11 tests d’intégration API, 6 tests de caméra**, TypeScript et export web réussis. Ces vérifications n’ont pas été relancées pour la rédaction de ce document. Les tests navigateur précédents ne remplacent pas une validation physique sur iPhone ou à bord.

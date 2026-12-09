# Définition des écrans — réservation et cabine 3D

Proposition du 7 décembre 2026, à discuter avant implémentation. Ce document précise le parcours ; il ne remplace pas encore le design du premier jet.

Précision demandée par l’utilisateur : l’écran de sélection présente le bateau en plein écran, avec ses ponts inférieurs et supérieurs et toutes les cabines du navire retenu.

Référence : [recherche du parcours officiel](RECHERCHE-PARCOURS-ET-3D.md).

## Direction du prototype

Le passager trouve une traversée, comprend l’emplacement de sa cabine et la choisit dans le bateau. La recherche doit rester rapide ; la sélection 3D est le moment visuel et fonctionnel principal.

Hypothèse proposée pour la démonstration : sélectionner un numéro de cabine dès la réservation. C’est une évolution proposée par rapport à la distinction actuelle entre catégorie réservée et emplacement choisi au check-in. Le brief du hackathon pourra conduire à déplacer ce même écran au check-in.

Les trois écrans décrits ici constituent le début du parcours. Ils sont suivis des informations des voyageurs, du récapitulatif et de la confirmation de démonstration. Appuyer sur « Continuer » depuis la 3D ne signifie pas que le voyage a déjà été acheté.

## Navigation et langage visuel communs

- Quatre destinations : Réserver, Mes voyages, Mon groupe, Compte. Barre d’onglets native Apple sur iOS ; navigation adaptée sur Android. La sélection 3D s’ouvre en plein écran avec la barre d’onglets temporairement masquée ; le retour retrouve la navigation habituelle.
- Navigation système en haut pour les écrans secondaires, avec retour et conservation des choix.
- Fond clair, texte bleu profond, jaune Corsica pour la sélection et l’action principale. Déclinaison sombre prévue dès la conception.
- Typographie système, champs et sélecteurs familiers, informations hiérarchisées et animations brèves.
- Sur les écrans ordinaires, action principale au-dessus de la barre d’onglets. Dans la vue 3D, action en surimpression après sélection, en respectant les zones sûres du téléphone.
- Cibles tactiles d’au moins 44 points sur iOS et 48 dp sur Android, texte agrandissable, états annoncés aux lecteurs d’écran.
- Un total concerne toujours explicitement les voyageurs et le véhicule du billet. Les montants des autres billets du groupe restent distincts.

## Écran 1 — Rechercher une traversée

### Objectif

Pouvoir lancer une recherche sans créer de compte et sans remplir une longue page de renseignements personnels.

### Premier écran visible

Titre « Réserver », puis formulaire organisé en groupes :

| Élément | Contenu et comportement |
| --- | --- |
| Départ | Recherche de port, suggestions et sélection explicite |
| Arrivée | Ports compatibles avec le départ ; action pour inverser les ports |
| Dates | Choix aller simple ou aller-retour, puis calendrier |
| Voyageurs | Résumé, par exemple « 2 adultes · 2 enfants » ; ouvre un panneau de compteurs |
| Véhicule | Résumé, par exemple « Sans véhicule » ou « 1 voiture » ; ouvre la configuration |
| Cabine | Préférence simple « Avec cabine » / « Sans cabine » pour filtrer les résultats utiles |
| Assistance | Accès « Besoins d’accessibilité » ; préférences fonctionnelles, sans questionnaire médical |
| Action principale | « Voir les traversées » |

Une action secondaire « J’ai déjà une réservation » permet de rejoindre directement un voyage et son choix de cabine lorsque le scénario le permet.

### Détails dans des panneaux dédiés

**Voyageurs :** adultes, enfants, bébés et nourrissons avec tranches d’âge lisibles ; animaux dans une section distincte. Un résumé visible évite de répéter tous les compteurs dans le formulaire principal.

**Véhicule :** choix du type, puis marque/modèle ou dimensions selon les données disponibles ; équipements modifiant le gabarit et élément tracté si pertinent. Une seule voiture par billet. Pour plusieurs véhicules, proposer de créer ou rejoindre un groupe de réservations.

**Accessibilité :** besoin d’une cabine adaptée, trajet sans escalier et besoin d’accompagnement. Les préférences de présentation audio/texte se règlent aussi depuis le compte ; une préférence audio ne doit pas rendre les informations textuelles indisponibles.

### Règles d’interaction

- Conserver les valeurs si le passager ferme un panneau ou revient des résultats.
- Un changement de départ conserve l’arrivée seulement si la liaison reste compatible ; sinon expliquer qu’il faut la choisir à nouveau.
- Retour après l’aller uniquement ; pas de date de retour requise en aller simple.
- Afficher l’erreur près du champ concerné. Le bouton explique le champ manquant lorsqu’une recherche ne peut pas être lancée.
- Pendant la recherche, empêcher les doubles envois et afficher un état de chargement.

### Intention visuelle

Formulaire compact et lisible. Le logo et les couleurs portent la marque ; une grande image décorative ne repousse pas les champs et le bouton sous le premier écran.

## Écran 2 — Comparer les traversées

### Objectif

Choisir un départ en comprenant les horaires, le navire prévu et ce qui est inclus dans le prix.

### Composition

En haut : retour système, titre « Traversées », résumé du trajet et action « Modifier ». Une ligne de dates proches permet de comparer les journées sans refaire la recherche.

Filtres utiles : horaire, durée, budget et présence de cabines compatibles. Ne pas accumuler les filtres secondaires au premier niveau.

Chaque résultat affiche :

- Ports, date, heure de départ et heure d’arrivée.
- Mention visible « lendemain » si nécessaire, et durée.
- Navire prévu lorsque l’information est disponible ; sinon indication explicite que le navire reste à confirmer.
- Disponibilité de cabines correspondant à la capacité et aux besoins demandés.
- Prix pour le billet recherché, taxes comprises, avec mention explicite de l’inclusion ou non de la cabine.
- Action « Choisir ce départ ».

### Exemple fictif de composition

> Toulon → Bastia · 18 juin
>
> 20:00 → 07:00 le lendemain · 11 h
>
> Mega Regina · cabines pour 4 disponibles
>
> 240 € pour 2 adultes, 2 enfants et 1 voiture
>
> Cabine à ajouter à l’étape suivante

Tous ces éléments constituent un jeu de démonstration. Ils ne décrivent pas une affectation réelle du Mega Regina ni un prix commercial vérifié.

### Règles d’interaction

- Choisir un départ ouvre ses cabines, avec les paramètres de recherche transmis.
- Si le passager a demandé une cabine et qu’aucune cabine compatible n’est disponible, le résultat le signale et ne promet pas une sélection possible à l’étape suivante.
- Si le navire n’est pas connu, ne pas afficher le plan d’un autre bateau comme s’il correspondait au départ.
- Les catégories « moins cher » ou « plus rapide » ne s’affichent que si la comparaison des résultats le démontre.
- Si une recherche échoue, conserver le résumé et proposer de réessayer. Si aucun départ ne correspond, proposer un changement de date ou de port.

### Aller-retour

Le retour se choisit séparément : date, traversée, navire et cabine peuvent différer de l’aller. Pour la première démonstration, privilégier un aller simple complet. Si l’aller-retour est affiché comme disponible dans le prototype, tout son parcours doit fonctionner ; sinon ne pas proposer un contrôle actif inachevé.

## Écran 3 — Choisir ma cabine en 3D

### Objectif

Comprendre où se trouve la cabine, ce qu’elle propose et ce qu’elle coûte, puis poursuivre la réservation sans perdre le contexte du bateau.

### Composition

| Zone | Contenu |
| --- | --- |
| Retour en surimpression | Bouton en haut à gauche, nom du navire et pont courant en libellés compacts |
| Contrôles de pont | « Pont supérieur » et « Pont inférieur », plus accès direct aux ponts ; commandes indisponibles aux extrémités |
| Scène plein écran | Bateau en coupe, ponts inférieurs et supérieurs, toutes les cabines du navire retenu, orientation avant/arrière |
| Commandes discrètes | Recentrer, zoom accessible, filtres, légende et accès à la liste |
| Fiche après sélection | Panneau inférieur repliable, affiché uniquement après avoir touché une cabine |
| Action après sélection | « Continuer · 329 € » dans l’exemple fictif, au-dessus de la zone sûre inférieure |

La scène remplit l’écran, derrière les commandes flottantes. Les boutons et textes restent dans les zones sûres pour ne pas passer sous l’encoche ou l’indicateur d’accueil. Avant sélection, aucune grande fiche ne réduit la surface du bateau. Après sélection, le panneau inférieur affiche les détails et peut être replié pour retrouver la vue dégagée. Le retour conserve les choix.

### Tous les ponts et toutes les cabines

Le périmètre demandé couvre toutes les cabines du navire de démonstration, réparties sur leurs vrais ponts. Les ponts sans cabine restent des repères de contexte utiles. Cela demande un relevé complet du plan retenu avant d’annoncer une couverture complète ; le schéma simplifié du premier jet ne remplit pas encore cette exigence.

La vue éclatée montre l’organisation des niveaux et permet d’isoler un pont pour le sélectionner précisément. Les cabines des autres ponts restent présentes dans les données et redeviennent visibles en changeant de niveau. Les numéros et prix apparaissent au zoom utile pour garder la vue d’ensemble lisible.

### Séquence 3D

1. Entrée avec le bateau en plein écran, cadré sous un angle lisible montrant ses niveaux ; pas de rotation automatique permanente.
2. Les commandes de pont supérieur/inférieur ou le sélecteur direct changent le niveau actif ; les autres ponts s’effacent ou s’écartent pour révéler toutes les cabines du pont sélectionné.
3. Toucher une cabine compatible la sélectionne dans le panier provisoire et ouvre sa fiche.
4. La caméra se rapproche modérément, en gardant visibles l’orientation et le contexte du pont.
5. Toucher une autre cabine actualise la sélection et le total ; revenir à la vue générale conserve cette sélection.
6. « Continuer » transmet le choix au récapitulatif suivant. La disponibilité sera revérifiée par le serveur.

Réduire les mouvements de caméra lorsque le système demande des animations réduites. La manipulation de la scène ne doit pas bloquer le geste de retour du téléphone.

### Fiche de cabine

Exemple entièrement fictif :

> Cabine 5124 · Pont 5
>
> 4 couchages · Hublot · Salle d’eau
>
> Cabine : 89 €
>
> Traversée : 240 € · Total : 329 €

Les photos, couchages et équipements doivent correspondre à la cabine ou être présentés comme une illustration de catégorie. Les données manquantes ne doivent pas être déduites visuellement du modèle 3D.

La sélection doit rester clairement provisoire : elle ne signifie ni paiement, ni garantie de disponibilité, ni rétention exclusive tant que le serveur ne l’a pas confirmée.

### États de cabine

| État | Représentation proposée |
| --- | --- |
| Disponible et compatible | Surface claire, contour lisible, prix visible au zoom utile |
| Indisponible | Atténuation et motif ou symbole distinct, raison dans la fiche |
| Incompatible avec les besoins | Repère distinct et explication ; pas de sélection silencieusement autorisée |
| Sélectionnée sur ce billet | Jaune, contour renforcé et coche |
| Cabine du groupe | Repère nominatif limité au prénom/pseudonyme autorisé ; distinguer la sélection de l’attribution confirmée |

La couleur ne constitue jamais l’unique indication. Ne pas afficher tous les prix à l’échelle du bateau entier : ils apparaissent sur la zone zoomée et dans la fiche. La liste montre les mêmes prix et disponibilités.

### Voyager ensemble

Une action « Nous rapprocher » apparaît lorsque le voyage appartient à un groupe ayant plusieurs billets compatibles avec le même départ.

Un panneau récapitule le nombre de cabines demandé et les contraintes de chaque billet. L’app propose une combinaison et montre les cabines dans le bateau, avec une explication courte du résultat ou du compromis.

La proximité se mesure par les couloirs et connexions autorisées. Le budget, les couchages et les contraintes d’accessibilité restent prioritaires. Le prix du billet courant reste séparé des montants dus par les autres membres. Un participant ne valide pas les modifications des autres titulaires sans leur accord.

Pour la démonstration, un groupe préchargé peut illustrer cette fonction sans allonger l’écran de recherche.

### Version accessible et erreurs

- La liste permet toutes les mêmes sélections sans manipuler la 3D.
- Lecture des numéros, catégories, capacités, prix et états avec VoiceOver/TalkBack.
- Toucher un petit volume ne doit pas être la seule manière de choisir : zoom et liste restent accessibles.
- Une cabine adaptée et un itinéraire sans escalier sont deux propriétés distinctes à vérifier.
- Si la 3D ne charge pas, proposer la liste et conserver le choix courant.
- Si une cabine devient indisponible, expliquer le changement, retirer sa sélection provisoire et présenter des alternatives compatibles.
- En absence de réseau, ne pas afficher une validation de réservation réussie.

## Après ces trois écrans

La connexion ou l’inscription peut intervenir avant la finalisation sans effacer les choix. Elle sera accessible à tout moment depuis Compte. Pour le prototype, distinguer compte de démonstration et intégration Corsica Club réelle.

Le passager vérifie ensuite les voyageurs, le véhicule, la cabine et le total. La confirmation de démonstration alimente Mes voyages. Ce voyage redonne accès au billet, à la cabine et au guidage.

L’ouverture d’une cabine et la coordination avec le steward restent conditionnées à la procédure réelle à confirmer. Ce point ne doit pas être inventé dans le parcours de réservation.

## Périmètre du prochain travail visuel

Produire les compositions de ces trois écrans avec un même scénario fictif : 2 adultes, 2 enfants, 1 voiture, une traversée de nuit et une cabine pour 4. Montrer la 3D plein écran avant sélection, la navigation entre ponts inférieurs et supérieurs, puis une cabine sélectionnée avec sa fiche repliable.

Réutiliser les couleurs et la navigation native du projet. Les prochaines maquettes devront permettre de juger la lisibilité du prix, la place de la scène, le changement de pont et l’action principale avant de commencer l’implémentation.

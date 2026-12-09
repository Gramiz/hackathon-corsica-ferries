# Plans publics de navires Corsica Ferries

Recherche et téléchargement : 6 décembre 2026.

## Résultat

Deux PDF publics ont été téléchargés et examinés visuellement. Le Mega Regina est un candidat intéressant pour le prototype : son plan montre les cabines individuellement avec leurs numéros sur les ponts 4, 5 et 6, les couloirs et les liaisons verticales. Le choix du navire reste à confirmer avec le brief du hackathon.

Page de découverte : [TCS Ferries — Corsica Ferries, section Plans des navires](https://tcs-ferries.ch/fr/reedereien/corsica-ferries).

## Mega Regina

- Copie locale : [mega-regina-plan-public.pdf](mega-regina-plan-public.pdf).
- [PDF public chez TCS Ferries](https://tcs-ferries.ch/documents/10/YAH_710x1940_6W0bFey.pdf).
- [Lien équivalent publié par ADAC Ferries](https://adac-faehren.de/documents/10/YAH_710x1940_6W0bFey.pdf).
- Une page grand format, avec plans par pont et vue de profil.
- Cabines représentées et numérotées individuellement sur les ponts 4, 5 et 6.
- Couloirs, escaliers, symboles d’ascenseurs, réception et espaces communs visibles.
- Métadonnées du fichier : création et modification le 22 avril 2022. Cette date décrit le fichier, pas une validation de la configuration actuelle du navire.
- Le texte ne ressort pas avec l’extraction standard testée ; le document a été contrôlé par rendu visuel.

## Pascal Lota

- Copie locale : [pascal-lota-plan-public.pdf](pascal-lota-plan-public.pdf).
- [PDF public chez TCS Ferries](https://tcs-ferries.ch/documents/11/YAH_PLAN_18_04_2017_APZK7WH.pdf).
- [Lien équivalent publié par ADAC Ferries](https://adac-faehren.de/documents/11/YAH_PLAN_18_04_2017_APZK7WH.pdf).
- Une page grand format, avec plans par pont et vue de profil.
- Zones de cabines sur les ponts 6 et 7, avec plages de numéros : par exemple 6001–6112 et 7001–7007.
- Escaliers, symboles d’ascenseurs, garages et espaces communs visibles.
- La numérotation est moins détaillée que celle du plan du Mega Regina : les zones portent surtout des plages de numéros, sans identifier chaque cabine.
- Métadonnées du fichier : création le 18 avril 2017, modification le 19 avril 2017. La configuration actuelle reste à confirmer.

## Utilisation envisagée pour le hackathon

- Prendre le plan réel d’un navire comme référence visuelle.
- Relever ensuite les cabines et les passages utiles pour rendre le plan interactif ; un PDF seul ne fournit pas automatiquement les données de navigation.
- Commencer éventuellement par un pont détaillé et ses connexions vers un autre pont.
- Ajouter des prix, disponibilités, voyageurs et incidents fictifs cohérents pour la démonstration.
- Valider avec les organisateurs les différences éventuelles entre le plan public et la configuration actuelle.

## Ce que ces plans ne confirment pas

- Les prix ou disponibilités en temps réel.
- La disposition et les dimensions exactes de chaque couchage.
- La largeur, l’absence de seuil et l’accessibilité de chaque passage.
- Les fermetures opérationnelles et les équipements en panne.
- La position d’un passager à bord et les emplacements de balises ou QR codes.

Ces éléments peuvent être renseignés dans le jeu de données du prototype et identifiés comme simulés. Pour un déploiement réel, ils devront être confirmés ou fournis par la compagnie.

## Relevé utilisé dans la vue 3D — 7 décembre 2026

Le fichier `packages/shared/src/ship-layout.ts` contient une transcription manuelle de 738 numéros : 271 au pont 4, 316 au pont 5 et 151 au pont 6. Les rangées et blocs conservent une organisation inspirée du document, avec des coordonnées normalisées pour l’affichage.

La vue 3D représente également les niveaux 2, 3, 3C et 7 à 10 comme contexte. La transcription, les éventuelles erreurs de numéro et l’exhaustivité du relevé restent à vérifier avec la compagnie. Les volumes, circulations, capacités, équipements, prix et disponibilités servent à la démonstration et ne constituent pas un relevé opérationnel validé.

## Repères à bord — 8 décembre 2026

`apps/mobile/src/features/reservation/boat/ship-pois.ts` référence les espaces Gusto, réception et boutique au pont 6 ; Palace, Dolce Vita, café, Riviera et Yellow’s au pont 7 ; bar, auditorium et conférences au pont 8 ; solarium au pont 10. Les positions sont approximatives et normalisées pour le modèle schématique. Les zones de liaisons verticales servent de repères visuels ; leur position et leur accessibilité ne constituent pas un relevé de circulation validé.

Les sorties affichées reprennent des pictogrammes visibles sur le document, aux ponts 3, 5, 7 et 8. Elles ne décrivent ni toutes les sorties actuelles ni une consigne d’évacuation. Le prototype ne calcule aucun itinéraire d’urgence.

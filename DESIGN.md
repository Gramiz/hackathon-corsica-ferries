# Interface — premier jet

État : direction appliquée au socle, sans revue finale à la demande de l’utilisateur.

## Identité

Les couleurs de référence relevées sur le site Corsica Ferries sont le jaune `#FFED00` et le bleu `#252B6A`. Elles servent aux actions, à la sélection des cabines et aux repères structurants. La police reste celle du système sur chaque téléphone.

## Tokens actuels

Les valeurs exécutables sont dans `apps/mobile/src/theme/index.ts`.

| Rôle | Clair | Sombre |
| --- | --- | --- |
| Fond | #F6F7FA | #101526 |
| Surface | #FFFFFF | #1A2137 |
| Texte | #20264F | #F4F5FA |
| Texte secondaire | #59617A | #B3BDD2 |
| Séparateur | #DDE1EB | #39435C |
| Accent | #FFED00 | #FFED00 |
| Texte sur accent | #252B6A | #252B6A |
| Action principale hors accent | #252B6A | #BFC5FF |

## Navigation et composants

- Quatre onglets système : Réserver, Mes voyages, Mon groupe et Compte.
- Recherche, résultats et récapitulatif utilisent des formulaires et listes natives.
- La sélection de cabine s’ouvre en plein écran, avec le bateau 3D, un retour et des commandes flottantes. Les onglets réapparaissent au retour.
- Les ponts inférieurs et supérieurs sont accessibles ; les cabines se trouvent sur les ponts 4, 5 et 6 dans le relevé actuel.
- La fiche de cabine est repliable et n’apparaît qu’après sélection.
- Navigation système pour le guidage et le parcours équipage.
- Interrupteurs natifs pour les préférences et les équipements.
- Actions d’au moins 48 unités de haut, avec états désactivé et en cours.
- La 3D possède une liste alternative sélectionnable. Le guidage conserve un schéma SVG.
- Les volumes et coordonnées du bateau sont schématiques. Les capacités, équipements et prix sont des données de démonstration.
- Les cabines sélectionnées ont une coche ; les cabines indisponibles ont un libellé et une croix.
- Les données de démonstration et la position simulée sont signalées dans l’interface.

## À affiner

Le rendu natif des nouveaux écrans, les gestes et performances 3D, les très grandes tailles de texte, le contraste de la scène et la lecture VoiceOver/TalkBack restent à examiner sur appareils lors d’une phase de vérification autorisée. Aucune revue visuelle finale n’est revendiquée.

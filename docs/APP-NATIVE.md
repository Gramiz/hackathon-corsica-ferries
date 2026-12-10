# Application native — navigation et recommandations Apple

Périmètre : iPhone et téléphones Android. Le web conserve son parcours de check-in. L’app sert à consulter son billet et à se déplacer à bord.

## Recommandations étudiées et décisions

Sources Apple consultées le 10 décembre 2026 :

- [Tab bars](https://developer.apple.com/design/human-interface-guidelines/tab-bars) : trois sections stables, Carte, Services et Mon billet ; symboles et libellés, état conservé en changeant d’onglet. Le scan est une action dans la carte.
- [Sheets](https://developer.apple.com/design/human-interface-guidelines/sheets) : sélection d’un départ, d’une destination ou d’un pont dans une présentation système, avec fermeture explicite et gestes système.
- [Loading](https://developer.apple.com/design/human-interface-guidelines/loading) et [Launching](https://developer.apple.com/design/human-interface-guidelines/launching) : l’intro demandée reprend les images et le bateau du web pendant la préparation réelle du rendu. Pas de délai minimal artificiel ni de pourcentage inventé. Après huit secondes, une action permet de continuer en 2D. Le lancement système reste distinct de l’intro animée.
- [Accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility) : textes système redimensionnables, corps de 17 points, contrôles d’au moins 44 points sur iOS (48 pour les actions principales), SF Symbols, thèmes clair/sombre et prise en compte de Réduire les animations. Les instructions textuelles complètent la carte.

La palette Corsica s’exprime dans les surfaces et les actions. La barre d’onglets utilise le matériau natif du système. Aucun comportement ne dépend d’un survol.

## Réutilisation du web

Le modèle nocturne, les textures de la livrée, les ponts, les cabines, les lieux, les trajets et le parseur QR proviennent du code existant. Les images du web sont embarquées dans l’application. Les composants HTML/CSS ont une présentation native ; les données métier ne sont pas dupliquées.

`NativeMapProvider` conserve départ, destination, pont, options et progression entre les onglets. Le composant Carte reste monté après son premier rendu. Le passage 2D/3D conserve la scène. Un échec de rendu libère la scène et propose le plan.

La position provient d’un repère scanné, de son code ou d’un lieu choisi. Elle n’est pas déduite du billet. La progression se confirme manuellement aux changements de pont. Le suivi des pas natif n’est pas activé dans cette version.

La caméra est demandée uniquement à l’ouverture volontaire du scanner. Le refus n’empêche pas la saisie manuelle. La caméra ne sert pas à enregistrer des images ni du son.

Le dernier billet reçu est conservé sur le téléphone. Hors connexion, la consultation reste possible et les données sont signalées comme anciennes. Modifier les cabines ou un groupe nécessite une validation serveur. L’app ne ferme pas la session après l’enregistrement web.

## Vérification

Les commandes TypeScript et les tests du domaine sont exécutés pendant l’implémentation. Les exports iOS, Android et web ainsi que les observations sur simulateur sont rapportés dans le bilan de livraison. Un simulateur ne valide ni le scan d’un QR physique ni les performances GPU sur un téléphone réel.

Le billet, l’accessibilité des passages et les emplacements restent des données de démonstration ; aucune intégration commerciale n’est annoncée.

### Résultats de cette implémentation

- TypeScript : trois workspaces vérifiés.
- Domaine partagé : 42 tests réussis ; géométrie et gestes du bateau : 28 tests réussis.
- Compilation native iOS : réussie sur iPhone 17 simulé, iOS 26.1.
- Exports de production iOS, Android et web : réussis.
- Observés dans le simulateur : bateau 3D, trois onglets, billet et lien vers la cabine, services et actions de guidage, feuille du scanner sans demande automatique de permission, lien `guidance?depart=R-7-AV&place=information`, trajet de 53 m et instructions. Inspection complémentaire en thème sombre et taille de texte `accessibility-medium` ; réglages initiaux rétablis.
- Les transitions de pont du modèle sont immédiates sur le rendu natif pour conserver l’intérieur visible ; les mouvements de caméra suivent Réduire les animations. Les effets décoratifs du trajet sont statiques afin de préserver la batterie.
- Restent à valider sur téléphone réel : caméra et QR physiques, qualité des gestes et coût GPU. Android a été exporté, sans vérification visuelle sur émulateur dans cette session.

Après ajout de `expo-camera`, reconstruire le client natif (`npm run ios` ou `npm run android`) ; un ancien client de développement ne contient pas ce module. Le message d’autorisation est configuré dans `app.config.ts`.

Le contrôle final a également vérifié le pont 4 et son marqueur de cabine en 3D, puis la bascule 2D : les panneaux restent au-dessus du plan, et le plan se centre sur la position ou la destination. Captures locales dans `tmp/native-app-review/` (non versionnées).

## Carte et billet — refonte du 10 décembre 2026

La carte s’ouvre sans en-tête ni panneau permanent. Le bateau occupe l’espace disponible au-dessus des onglets. Le bouton GPS ouvre un panneau non modal, développé, compact ou masqué ; masquer le panneau conserve le trajet et laisse manipuler la carte. Les sélecteurs et le scanner restent dans une feuille système. Le retour Android replie puis masque le panneau avant de quitter la carte. La commande « Pont n » partage sa présentation avec la sélection des cabines. Choisir une destination conserve le pont affiché ; la position déclarée puis les étapes du trajet déterminent le pont du guidage.

Services et cabines du billet préparent le trajet dans le même état partagé. L’action « M’y rendre » d’une fiche revient à la carte, même lorsqu’elle a été ouverte depuis Services. Les lignes de services ne répètent plus cette action.

Le billet reprend la structure de la carte d’embarquement web : départ/arrivée avec leurs dates, navire, titulaire, voyageurs, véhicule/plaque et cabines. Les règles de calendrier et les horaires indicatifs sont partagés dans `packages/shared/src/boarding-pass.ts`. L’arrivée du lendemain et les embarquements indicatifs la veille sont gérés. Les horaires restent des hypothèses de démonstration ; aucun QR officiel n’est fourni par le contrat actuel. L’app affiche donc un état indisponible et renvoie au billet officiel. Le motif QR décoratif du web n’est pas reproduit comme code valide.

La liste des voyageurs et les actions de groupe se déplient. Les dossiers de démonstration ont été retirés de la page native. Le choix de cabines conserve les quotas, types, disponibilités et validations serveur, avec une commande de pont commune et les outils secondaires dans « Options du plan ». L’intro native existante est conservée.

Validation de la refonte : TypeScript sur les trois workspaces ; 44 tests partagés et 28 tests de géométrie/gestes réussis ; exports iOS, Android et web réussis. Captures issues de l’iPhone 17 simulé, iOS 26.1, dans `tmp/mobile-redesign/` : carte 3D et panneau d’itinéraire via lien de repère, billet avec données en cache, variante sombre et texte agrandi. Les réglages du simulateur ont été rétablis. L’outil de contrôle interactif du simulateur est indisponible dans cette session : les gestes, boutons, défilements et transitions entre les fiches restent à vérifier manuellement, ainsi que caméra physique et Android. Ces captures ne constituent pas une validation complète du parcours interactif.

# Navire interactif web

Périmètre confirmé le 9 décembre 2026 : navigateur ordinateur et téléphone. Le site constitue le livrable principal du hackathon ; la version native reste disponible dans le socle commun.

THESIS: choisir une cabine dans le contexte du bateau, comparer des combinaisons pour un groupe et comprendre son accès à bord.

OWN-WORLD: direction « Traversée de nuit » validée le 9 décembre 2026, troisième maquette. Bleu Corsica #252B6A, jaune #FFED00 pour la sélection et les actions, fond nocturne, bateau blanc et jaune, typographie système. Résumé à gauche et ponts à droite sur ordinateur, fiche inférieure sur téléphone. DESIGN.md porte le contrat détaillé et la référence visuelle conservée dans docs/design/.

STORY: ouvrir une réservation déjà commencée, chercher des cabines proches dans un budget, modifier la proposition et renvoyer une sélection validée. À bord, choisir un repère de départ et suivre un trajet tenant compte des incidents.

FIRST VIEWPORT: navigation web et formulaire ports/date/voyageurs/véhicule. La carte immersive possède son retour, le sélecteur de pont et une alternative en liste. Consulter une cabine et l’ajouter sont deux actions distinctes.

CONSTRAINT: les plans officiels du navire ne sont pas encore disponibles. Concevoir interface, matériaux et interactions sur les données de démonstration ; remplacer ensuite ponts, cabines, repères et graphe à partir des sources fournies. La maquette ne prouve aucune disposition réelle. La nouvelle direction est validée mais pas encore implémentée ni vérifiée.

FINISH REVIEW: parcours et captures examinés dans Chromium à 1440 × 1000 et 390 × 844. Corrections : ouverture automatique erronée de la liste sur le web et bateau rogné par le panneau bureau. Proposition pour six personnes, validation serveur et retour au récapitulatif vérifiés. Safari et gestes sur téléphone réel restent à contrôler. Les plans officiels sont attendus. Voir docs/ETAT-WEB.md et DESIGN.md. Aucun nouveau bitmap livré dans cette itération.

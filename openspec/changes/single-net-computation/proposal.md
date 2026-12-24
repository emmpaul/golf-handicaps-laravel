# Proposition : le net d'un joueur-round calculé à un seul endroit

## Why

Le handicap de jeu et le net se calculent par deux chemins (issue GitHub 72). `NetRanking::rank()` n'accepte qu'un parcours évalué pour toutes les lignes. Dans une partie virtuelle, chaque joueur-round a le par de son propre round : `VirtualMatch` refait donc le calcul de son côté. Le repli d'un parcours sans rating (par du round, slope 113) est écrit dans quatre fichiers, et les pages reçoivent la rating absente sous deux formes.

Aucun écart de calcul n'a été trouvé. C'est un risque : deux commits (324e1ec, 96dded7) n'ont servi qu'à ajouter des tests qui gardent les deux chemins égaux.

Les changements dont celui-ci dépend sont terminés : `handicap-index`, `course-rating-sgt` et `single-course-match-and-round-order` (issue 71) sont archivés. `virtual-match` est livré en 0.5.0 et attend son archivage.

## What Changes

- Chaque joueur-round porte son propre par et la rating confirmée de son parcours. Un seul module choisit entre cette rating et son repli, puis calcule le handicap de jeu, le net et le rang, pour la page d'un round, l'accueil, la liste des rounds et la partie virtuelle.
- Le repli est écrit une fois. Le calcul des différentiels ne partage que lui.
- La rating confirmée d'un parcours se lit à un seul endroit pour la page d'un round, l'accueil et la partie virtuelle. L'appelant du classement n'a plus à la fournir pour éviter une requête.
- La page d'un round et la partie virtuelle reçoivent la rating sous une seule forme, `null` sans rating confirmée. Les textes affichés ne changent pas.
- Des tests changent de niveau ou partent, comme l'issue le demande. Le design (D5) les nomme, avec ce qui les couvre.

Non-objectifs :

- changer un nombre, un texte ou un ordre affiché ;
- stocker le handicap de jeu ou le net (ADR 0010) ;
- toucher au calcul de la page Coups, fait dans le navigateur ;
- changer la rating nulle qu'envoient la page Parcours et la page « Calcul de l'index » ;
- retirer de `Whs::courseHandicap()` le cas sans parcours, que la table de cas partagée avec le front emploie.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

Aucune. Les exigences « Handicap de jeu d'un round », « Classement net d'un round », « Rating affichée sur le round » (spec `rounds`), « Dernier round » (spec `home-dashboard`) et « Net d'un joueur-round » (delta de `virtual-match`) décrivent déjà le comportement, qui ne change pas. `.openspec.yaml` porte donc `skip_specs: true`.

## Impact

- Domaines `Handicaps` et `Rounds` ; pages `rounds/show.tsx` et `rounds/compare.tsx`.
- Aucune route, aucune migration, aucune dépendance. Chaque page garde son nombre de requêtes SQL.
- Documentation : `ARCHITECTURE.md` et `CHANGELOG.md`. Pas d'ADR nouvelle : l'ADR 0010 décide déjà du calcul pur et à la lecture.
- Accès et confidentialité : rien ne change. Les pages restent derrière la session du code d'accès, et aucune donnée nouvelle ne sort.
- Changements ouverts : `virtual-match` et `isolate-demo-round-draws` sont terminés et n'attendent que leur archivage. Aucun conflit.
- Retour arrière : annuler les commits. Aucune donnée n'est écrite autrement.

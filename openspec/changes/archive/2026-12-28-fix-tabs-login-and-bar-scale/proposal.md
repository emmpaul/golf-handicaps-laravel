# Proposition : corriger l'onglet actif, l'en-tête Handicaps, la connexion et l'échelle des barres

## Why

L'audit du 25 décembre 2026 a trouvé quatre défauts d'interface, de gravité faible et sans perte de données. L'écran y contredit ses propres chiffres, rejoue une page pour rien ou perd un lecteur d'écran.

Les quatre tiennent sur le code actuel. BUG-32, seulement plausible dans l'audit, a été reproduit : la plus haute barre fait 55 px au lieu de 110.

## What Changes

- **En-tête du joueur (BUG-51).** Toucher l'onglet d'un joueur relit aussi son index, sa tendance et sa pastille « PROVISOIRE ». Aujourd'hui, si un autre membre vient d'enregistrer un round, l'ancien index reste au-dessus du nouvel historique. La page « Calcul de l'index » a le même défaut : l'étape 05 montre l'ancien index sous la nouvelle moyenne. Elle reçoit la même correction, parce que sa spec lui donne les règles de choix du joueur de la page Handicaps.
- **Fragment `#` dans l'adresse (BUG-36).** Sur `/rounds#x`, toucher l'onglet Rounds remonte la page par un défilement doux au lieu de la recharger. La page ouverte avec un fragment n'est plus préchargée pour rien, et l'entrée de page ne se rejoue plus quand seul le fragment change. L'onglet reste courant quand « précédent » puis « suivant » ramènent à une adresse dont le fragment a été tapé à la main.
- **Champ du code d'accès (BUG-52).** Pendant l'attente qui suit un code refusé, le champ n'est plus marqué invalide ni décrit par un message absent de l'écran. Sa bordure ambre disparaît avec le message. Les deux reviennent si le code est encore refusé.
- **Échelle des barres (BUG-32).** La hauteur des barres se calcule sur les 20 rounds dessinés, plus sur tout l'historique.

Non-objectifs :

- les formulaires d'ajout et de renommage d'un joueur (`players/inline-form.tsx`) et de création depuis l'éditeur (`round-editor/line-players.tsx`), qui ont le même défaut que BUG-52 : l'idée ne vise que la connexion ;
- mettre à jour une page ouverte sans geste de l'utilisateur ;
- changer la hauteur du graphique, le nombre de barres ou leurs étiquettes ;
- donner un sens au fragment, qui ne mène à aucun endroit de la page ;
- le bandeau « Hors ligne » (`offline-banner.tsx`), qui ne reconnaît plus la copie affichée au retour par l'historique sur un fragment tapé à la main : défaut voisin de BUG-36, dans une autre capacité.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `handicap-index` : deux exigences nouvelles, « Joueur relu à chaque changement d'onglet » et « Échelle du graphique des différentiels ».
- `app-shell` : une exigence nouvelle, « Fragment d'adresse ignoré ».
- `loading-feedback` : « Attente de l'ouverture de session » dit ce que devient le champ pendant l'attente et à la réponse.

## Impact

- Front seulement : `pages/handicaps/index.tsx`, `pages/handicaps/computation.tsx`, `differential-bars.tsx`, `sections.ts`, `nav-link.tsx`, `app-layout.tsx`, `page-top-row.tsx`, `pages/login.tsx` et leurs tests.
- Documentation : `ARCHITECTURE.md`, `DESIGN.md`, `CHANGELOG.md` et la carte du skill `verify-golf-handicaps`.
- Aucune route, aucune migration, aucune dépendance. Le serveur lit déjà les joueurs à chaque changement d'onglet : aucune requête SQL de plus.
- Accès et confidentialité : rien ne change. La relecture exige la session du code d'accès, et les données ajoutées à la réponse sont déjà envoyées à l'ouverture de la page.
- Dépendances : `visual-redesign`, `index-computation-page`, `optimize-performance` et `polish-mobile-feel` sont archivés. Des changements encore ouverts, seul `lost-writes-and-hidden-menu` touche `app-shell`, sur une autre exigence.
- Retour arrière : annuler les commits.

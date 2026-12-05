## MODIFIED Requirements

### Requirement: Mise en page de la page d'un round
À 390 px, la page d'un round SHALL suivre le design : nom du parcours en titre de page 14 px sous la rangée du haut, méta en Geist Mono 500, 12 px, gris, 8 px dessous, libellés « CLASSEMENT NET » et « BRUT − HCP » 30 px plus bas, une ligne par joueur classé, puis la carte de score 44 px plus bas et la légende 16 px sous la carte.

#### Scenario: Ligne du classement
- **WHEN** l'utilisateur ouvre le round de référence à 390 px
- **THEN** chaque ligne a 18 px de marge verticale : le rang en Geist Mono 500, 18 px, gris, dans 22 px ; le nom en Geist 600, 22 px, après une pastille de 10 px à la couleur du joueur ; « 72 − 1 » dessous en Geist Mono 500, 15 px, gris ; le net à droite en Geist Mono 500, 44 px

#### Scenario: Rangées de la carte
- **WHEN** la carte de score s'affiche à 390 px
- **THEN** chaque rangée de trou fait 44 px de haut, le numéro en Geist Mono 500, 17 px, dans 40 px, « P4 · 8 » en Geist Mono 500, 12 px, gris, chaque score dans une colonne de 52 px ; les rangées de sous-total font 40 px, fond `oklch(0.215 0.007 260)`, rayon 8 px

### Requirement: Photo et explication sur la page d'un round
La page d'un round SHALL garder, sous la légende, la photo de la carte quand elle existe (rayon 12 px, proportions 16/10, fond `oklch(0.215 0.007 260)`) puis le lien « Comment l’index est calculé » vers la page « Calcul de l'index » (spec `handicap-index`), que le design ne dessine pas.

#### Scenario: Round avec photo
- **GIVEN** le round de référence de la base de démonstration, qui a une photo
- **WHEN** l'utilisateur ouvre le round à 390 px
- **THEN** l'image « Carte du round » s'affiche sous la légende, sur toute la largeur moins 20 px de chaque côté, aux coins de 12 px

#### Scenario: Lien vers le calcul
- **WHEN** l'utilisateur ouvre le round de référence et touche « Comment l’index est calculé »
- **THEN** la page `/handicaps/calcul` s'ouvre

### Requirement: Mise en page de l'éditeur
À 390 px, l'éditeur SHALL suivre le design : lien de retour (« Rounds » pour un nouveau round, « Round » pour une modification, « Importer » pour une vérification), titre « Nouveau round », « Modifier le round » ou « Vérifier la carte », champs PARCOURS et TEES côte à côte (reste et 110 px), DATE dessous, « LIGNES DE LA CARTE », les lignes, puis la grille. La barre d'onglets et le bouton Importer ne s'affichent pas.

#### Scenario: Nouveau round
- **WHEN** l'utilisateur touche « Saisie manuelle »
- **THEN** l'éditeur s'ouvre avec le lien de retour « Rounds » et le titre « Nouveau round », sans barre d'onglets

#### Scenario: Champs
- **WHEN** l'éditeur s'affiche à 390 px
- **THEN** chaque champ fait 48 px, fond `oklch(0.215 0.007 260)`, rayon 10 px, texte Geist 500, 16 px, sous un libellé en Geist Mono 500, 10 px, gris, à 6 px

#### Scenario: Cases de la grille
- **WHEN** la grille s'affiche à 390 px
- **THEN** chaque case fait 44 px de haut, rayon 8 px, Geist Mono 500, 16 px ; une case de score sous le par a le fond `oklch(0.7 0.17 25 / 0.22)` et la bordure `oklch(0.7 0.17 25 / 0.5)` ; une case de score vide, une fois en erreur, a le fond `oklch(0.78 0.16 60 / 0.08)` et la bordure `oklch(0.78 0.16 60 / 0.6)`

### Requirement: Barre d'enregistrement de l'éditeur
L'éditeur SHALL garder en bas de l'écran une barre collée au-dessus de la zone sûre, sur un dégradé du fond vers le transparent : les messages des problèmes restants joints par « · » en Geist 500, 13 px, ambre, après un point ambre de 6 px, puis le bouton d'enregistrement de 56 px, rayon 14 px. Le bouton garde ses libellés et son blocage (« Enregistrement bloqué tant que la carte est incohérente »).

#### Scenario: Problèmes restants
- **WHEN** la ligne 1 n'a pas de joueur et tout le reste est correct
- **THEN** la barre montre le message du joueur manquant en ambre et le bouton « 1 problème à corriger », fond `oklch(0.245 0.008 260)`, texte `oklch(0.5 0.01 260)`

#### Scenario: Carte cohérente
- **WHEN** tous les contrôles passent
- **THEN** la barre ne montre aucun message et le bouton « Enregistrer » a le fond `oklch(0.97 0.003 260)` et le texte `oklch(0.13 0.005 260)`

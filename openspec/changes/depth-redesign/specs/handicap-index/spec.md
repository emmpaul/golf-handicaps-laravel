## MODIFIED Requirements

### Requirement: Mise en page de la page Handicaps
À 390 px, la page Handicaps SHALL suivre le design : titre « Handicaps », un onglet en pilule par joueur (le sélecteur de « Un joueur à la fois sur la page Handicaps »), « INDEX ACTUEL », l'index du joueur choisi en grand, sa tendance et son résumé, le graphique des différentiels, le bloc STATS, l'historique, puis le lien « Comment l’index est calculé ».

#### Scenario: Onglets de joueur
- **WHEN** l'utilisateur ouvre `/handicaps` avec Gab, Manu et Sean, Gab choisi
- **THEN** chaque onglet fait 44 px de haut, rayon 999 px, Geist 600, 14 px, avec la pastille de 8 px du joueur ; celui de Gab a le fond et la bordure `oklch(0.97 0.003 260)` et le texte `oklch(0.13 0.005 260)`, les autres un fond transparent, la bordure `oklch(0.29 0.008 260)` et le texte gris

### Requirement: Graphique des différentiels
La page Handicaps SHALL montrer, sous « DIFFÉRENTIELS » et « COMPTE », une barre par round pour les 20 derniers rounds du joueur, du plus ancien au plus récent, dans 150 px de haut : différentiel au-dessus, date « J/M » dessous. Une barre qui compte dans l'index prend la couleur du joueur, les autres `oklch(0.33 0.008 260)`. Un différentiel nul ou négatif donne une barre de 4 px.

#### Scenario: Hauteur des barres
- **GIVEN** les différentiels de Gab sont 2,0, 5,5 et 11,0
- **WHEN** l'utilisateur ouvre `/handicaps` sur Gab
- **THEN** les barres font 20, 55 et 110 px de haut, au plus 36 px de large, coins du haut de 4 px, et portent au-dessus « 2 », « 5,5 » et « 11 »

#### Scenario: Barre qui compte
- **GIVEN** le round du 17 octobre 2026 compte dans l'index de Gab
- **WHEN** le graphique de Gab s'affiche
- **THEN** sa barre a la couleur `oklch(0.72 0.24 145)` et la date « 17/10 » dessous

### Requirement: Répartition des trous
Sous les trois valeurs, la page Handicaps SHALL répartir les trous joués en cinq classes d'écart : « Eagle ou mieux » (−2 ou moins, un 1 sur un par 3 compris), « Birdies » (−1), « Pars » (0), « Bogeys » (+1), « Double bogey + » (+2 ou plus, tous regroupés). Chaque classe donne son nombre de trous et son pourcentage, avec sa marque de score ; « Eagle ou mieux » ne s'affiche que s'il compte au moins un trou. Une barre de 12 px en donne les proportions.

#### Scenario: Répartition d'un round
- **GIVEN** Gab n'a joué que la carte de référence
- **WHEN** l'utilisateur ouvre `/handicaps` sur Gab
- **THEN** la répartition montre « Birdies » 3 et « 17% », « Pars » 11 et « 61% », « Bogeys » 4 et « 22% », « Double bogey + » 0 et « 0% », sans ligne « Eagle ou mieux »

#### Scenario: Répartition de deux rounds
- **GIVEN** Gab a joué la carte de référence et un second round sur les mêmes trous avec les scores de Manu de cette carte
- **WHEN** l'utilisateur ouvre `/handicaps` sur Gab
- **THEN** la répartition montre « Birdies » 4 et « 11% », « Pars » 16 et « 44% », « Bogeys » 11 et « 31% », « Double bogey + » 5 et « 14% »

#### Scenario: Trou en un sur un par 3
- **GIVEN** Gab n'a joué que la carte de référence, corrigée avec 1 au trou 3 (par 3)
- **WHEN** l'utilisateur ouvre `/handicaps` sur Gab
- **THEN** la répartition montre « Eagle ou mieux » 1 et « 6% », « Birdies » 3 et « 17% », « Pars » 10 et « 56% », « Bogeys » 4 et « 22% », et « MOY. BRUT » vaut « 70,0 »

#### Scenario: Barre des proportions
- **WHEN** la répartition de Gab sur la carte de référence s'affiche
- **THEN** la barre, fond `oklch(0.215 0.007 260)`, coins de 6 px, montre des segments séparés de 2 px de largeurs 16,7 %, 61,1 %, 22,2 % et 0 %, aux couleurs `oklch(0.7 0.17 25 / 0.55)` (birdies), `oklch(0.97 0.003 260 / 0.85)` (pars), `oklch(0.6 0.01 260 / 0.7)` (bogeys) et `oklch(0.4 0.01 260)` (double bogey +) ; un segment d'eagle prend `oklch(0.7 0.17 25)`

### Requirement: Mise en page du bloc STATS
À 390 px, le bloc STATS SHALL suivre le design : « STATS » 34 px sous le graphique ; les trois valeurs en colonnes égales, 16 px de marge verticale, valeur en Geist Mono 500, 30 px, libellé en Geist Mono 500, 10 px, gris ; la barre 18 px dessous ; une ligne de 40 px par classe ; les cases par par 22 px dessous, séparées de 1 px, coins du groupe de 12 px, fond `oklch(0.215 0.007 260)`.

#### Scenario: Ligne de classe
- **WHEN** la ligne « Pars » de Gab s'affiche
- **THEN** elle montre la marque de 18 px, « Pars » en Geist 500, 14 px, « 61% » en Geist Mono 500, 12 px, gris, et « 11 » en Geist Mono 500, 17 px, aligné à droite dans 40 px

#### Scenario: Case par par
- **WHEN** la case « PAR 4 » de Gab s'affiche
- **THEN** elle a 14 px et 12 px de marge, « PAR 4 » en Geist Mono 500, 10 px, gris, « 4,3 » en Geist Mono 500, 22 px, et « +0,3 » en Geist Mono 500, 11 px

### Requirement: Mise en page de la page « Calcul de l'index »
À 390 px, la page SHALL suivre le design « Calcul de l'index » : titre en Geist 600, 28 px ; chaque étape sous un libellé de section en Geist Mono 500, 11 px, dont le numéro prend la couleur du joueur ; lignes de règle en Geist 400, 15 px, interlignage 1,45 ; grands nombres en Geist Mono. Dès 320 px, rien ne défile de côté.

#### Scenario: Libellé d'étape
- **GIVEN** Gab choisi
- **WHEN** l'étape « 02 DIFFÉRENTIEL » s'affiche à 390 px
- **THEN** « 02 » est en `oklch(0.72 0.24 145)`, « DIFFÉRENTIEL » en gris, en Geist Mono 500, 11 px, 8 px au-dessus de la carte de l'étape, sans filet, et le différentiel « 1,0 » en Geist Mono 500, 36 px

#### Scenario: Escalier à 320 px
- **GIVEN** Manu avec 20 rounds
- **WHEN** l'utilisateur ouvre la page sur Manu à 320 px
- **THEN** les 20 marches tiennent dans la largeur, la marche 20 porte « 8 », et la page ne défile pas horizontalement

#### Scenario: Index en grand
- **WHEN** l'étape « 05 INDEX » de Gab s'affiche
- **THEN** l'index est en Geist Mono 500, 88 px, aligné à droite de « INDEX GAB »

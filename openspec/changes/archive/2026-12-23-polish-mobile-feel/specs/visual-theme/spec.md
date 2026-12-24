# Spec Delta

## ADDED Requirements

### Requirement: Noms accentués entiers
Un nom de joueur ou de parcours coupé en largeur MUST NOT être rogné en hauteur : accents des capitales, cédilles, jambages et virgules s'affichent en entier, que le nom tienne dans sa colonne ou finisse par « … ».

#### Scenario: Carte de score
- **GIVEN** un round de deux joueurs, « Éloïse » et « Zoé »
- **WHEN** l'utilisateur ouvre la page du round à 390 px
- **THEN** les en-têtes de la carte se lisent « ÉLOÏS » et « ZOÉ », accents compris

#### Scenario: Cédille et nom coupé
- **GIVEN** un joueur nommé « Jean-François Beauchemin-Lévesque »
- **WHEN** l'utilisateur ouvre l'accueil à 320 px
- **THEN** le nom finit par « … » et la cédille s'affiche en entier

#### Scenario: Gagnants ex æquo
- **GIVEN** un round gagné par Gab et Manu ex æquo
- **WHEN** l'utilisateur ouvre la page Rounds
- **THEN** la virgule de « Gab, Manu » s'affiche en entier

### Requirement: Ouverture et fermeture du calendrier
Le calendrier de l'éditeur SHALL s'ouvrir depuis le champ « Date », de l'échelle 0,95 à 1 et de l'opacité 0 à 1, en 250 ms, et se fermer de même en 150 ms. Fermé pendant son ouverture, il MUST repartir de son état du moment, sans saut. Sous mouvement réduit, il apparaît et disparaît d'un coup.

#### Scenario: Date choisie
- **WHEN** l'utilisateur ouvre le calendrier puis touche le 13
- **THEN** le calendrier se ferme en 150 ms et le champ montre la nouvelle date

#### Scenario: Fermeture pendant l'ouverture
- **WHEN** l'utilisateur ouvre le calendrier et appuie sur Échap 100 ms plus tard
- **THEN** l'opacité du calendrier descend jusqu'à 0 depuis sa valeur du moment, sans passer par 1

## MODIFIED Requirements

### Requirement: Rayons, ombre et filets
Chaque coin arrondi SHALL prendre l'un des rayons du design et chaque élément flottant l'ombre unique du design. Les séparations de liste MUST être des filets de 1 px, plus marqués sous un libellé de section qu'entre deux lignes.

#### Scenario: Rayons
- **WHEN** une page affiche une pilule, une feuille, un bouton principal collé en bas, une tuile, un champ, un sous-total et une case de coups
- **THEN** leurs rayons valent respectivement 999 px, 22 px (coins du haut), 14 px, 14 px (groupe de tuiles), 10 px, 8 px et 6 px

#### Scenario: Ombre
- **WHEN** la barre d'onglets, le bouton Importer, un toast, le calendrier de l'éditeur et la pilule « Hors ligne » s'affichent
- **THEN** chacun porte l'ombre `0 10px 30px rgba(0, 0, 0, 0.5)` et aucun autre élément ne porte d'ombre

#### Scenario: Filets
- **WHEN** une liste s'affiche sous un libellé de section
- **THEN** le filet sous le libellé est `oklch(0.27 0.008 260)` et le filet entre deux lignes `oklch(0.21 0.006 260)`, chacun de 1 px

### Requirement: Animations du design
Le système SHALL animer, comme le design, l'entrée des pages, l'appui sur un élément, la barre d'onglets, les onglets de joueur, le changement d'index, les barres de différentiels, les cases à cocher, le sélecteur de mode, les cases de coups, les tuiles d'import, le bouton d'enregistrement, le toast et la feuille. La courbe par défaut est `cubic-bezier(0.2, 0.8, 0.2, 1)`, notée « courbe » ci-dessous.

#### Scenario: Appui
- **WHEN** l'utilisateur appuie sur une ligne de liste, un onglet, un onglet de joueur, le bouton Importer, une tuile d'import ou le bouton « Enregistrer » de l'éditeur
- **THEN** la ligne passe à l'opacité 0,6 en 150 ms ; l'onglet à l'échelle 0,94, l'onglet de joueur à 0,96, le bouton Importer à 0,92, la tuile à 0,97 et le bouton « Enregistrer » à 0,98, chacun en 150 ms

#### Scenario: Changement d'onglet
- **WHEN** l'utilisateur passe de l'onglet Rounds à l'onglet Handicaps
- **THEN** le fond, la couleur et le remplissage (12 → 14 px) des deux onglets changent en 350 ms (courbe), le libellé « Handicaps » s'ouvre de 0 à 90 px de largeur maximale et de 0 à 8 px de marge en 350 ms (courbe), son opacité de 0 à 1 en 250 ms (`ease`), et celui de « Rounds » se referme de même

#### Scenario: Changement de joueur sur la page Handicaps
- **WHEN** l'utilisateur touche l'onglet de Manu alors que Gab est affiché
- **THEN** l'onglet de Manu prend son fond, sa couleur et sa bordure en 300 ms (courbe) ; l'index de Gab s'efface (opacité en 250 ms `ease`) en montant de 10 px (350 ms, courbe), l'index de Manu le remplace 140 ms plus tard en redescendant à sa place ; chaque barre de différentiel change de hauteur en 600 ms (courbe) et de couleur en 300 ms (`ease`)

#### Scenario: Barres à l'ouverture
- **WHEN** l'utilisateur ouvre la page Handicaps
- **THEN** chaque barre de différentiel part de 4 px de haut et grandit jusqu'à sa hauteur en 600 ms (courbe), et chaque segment de la barre de répartition du bloc STATS part d'une largeur nulle et s'élargit jusqu'à sa part en 700 ms (courbe), de nouveau à chaque changement de joueur

#### Scenario: Case à cocher
- **WHEN** l'utilisateur coche Sean sur la page Coups
- **THEN** le fond et la bordure de la case changent en 200 ms (`ease`), la coche apparaît en 200 ms (`ease`) et passe de l'échelle 0,4 à 1 en 300 ms (`cubic-bezier(0.3, 1.6, 0.5, 1)`)

#### Scenario: Sélecteur de mode
- **WHEN** l'utilisateur passe du mode « Écart » au mode « Complet »
- **THEN** le curseur clair glisse d'une demi-largeur en 350 ms (courbe), les libellés changent de couleur en 300 ms (courbe) et les cases de coups changent de fond en 300 ms (`ease`)

#### Scenario: Tuile d'import au survol
- **WHEN** le pointeur survole la tuile « Choisir une photo »
- **THEN** son fond passe à `oklch(0.2 0.006 260)` en 200 ms

#### Scenario: Bouton d'enregistrement
- **WHEN** le dernier problème de l'éditeur est corrigé
- **THEN** le bouton « Enregistrer » passe du fond `oklch(0.22 0.006 260)` au fond `oklch(0.97 0.003 260)` et du texte `oklch(0.5 0.01 260)` au texte `oklch(0.13 0.005 260)` en 300 ms (`ease`)

#### Scenario: Toast
- **WHEN** un message éphémère apparaît
- **THEN** il descend de 16 px et passe de l'échelle 0,96 à 1 en 400 ms (courbe), son opacité de 0 à 1 en 250 ms (`ease`), reste 2,2 s puis repart de même

#### Scenario: Feuille
- **WHEN** la feuille de confirmation s'ouvre puis se ferme
- **THEN** à l'ouverture, le voile change d'opacité en 300 ms (`ease`) et la feuille monte depuis le bas de l'écran (translation de 100 % à 0) en 400 ms (courbe) ; à la fermeture, la feuille redescend et le voile s'efface en 250 ms

#### Scenario: Même onglet touché
- **WHEN** l'utilisateur touche l'onglet de la section où il est déjà
- **THEN** la page remonte en haut par un défilement doux, sans rejouer l'entrée de page

### Requirement: Appui sur les boutons
Un bouton actif, plein, à contour ou carré à icône seule, SHALL passer à l'appui à l'échelle 0,98 en 150 ms (`ease-out`), ou à 0,92 s'il ne porte qu'une icône. Les jours du calendrier, qui portent un nombre, passent à 0,98. Un bouton désactivé MUST NOT bouger. Un lien texte, un bouton dessiné comme un lien, le retrait d'un alias, la ligne d'un joueur de la page Coups, une position du sélecteur de mode, « Distances » et la rangée des imports à vérifier de l'accueil SHALL répondre comme une ligne de liste : opacité 0,6 en 150 ms. Les contrôles dont « Animations du design » fixe l'appui gardent le leur.

#### Scenario: Bouton d'un formulaire
- **WHEN** l'utilisateur appuie sur « Ajouter » de la page Joueurs
- **THEN** le bouton passe à l'échelle 0,98 en 150 ms, puis revient à 1 en 150 ms quand il relâche

#### Scenario: Lien d'action dessiné en bouton
- **GIVEN** un import « À VÉRIFIER »
- **WHEN** l'utilisateur appuie sur « Vérifier »
- **THEN** le bouton passe à l'échelle 0,98 en 150 ms

#### Scenario: Bouton en pointillé de l'éditeur
- **WHEN** l'utilisateur appuie sur « Ajouter une ligne » dans l'éditeur de round
- **THEN** le bouton passe à l'échelle 0,98 en 150 ms

#### Scenario: Bouton à icône seule
- **WHEN** l'utilisateur appuie sur la corbeille d'un import, carrée de 44 px
- **THEN** elle passe à l'échelle 0,92 en 150 ms

#### Scenario: Calendrier de l'éditeur
- **GIVEN** le calendrier de l'éditeur ouvert sur octobre 2026
- **WHEN** l'utilisateur appuie sur la flèche du mois précédent, puis sur le 13
- **THEN** la flèche passe à l'échelle 0,92 en 150 ms, et le jour à 0,98 en 150 ms

#### Scenario: Flèche sans mois à montrer
- **GIVEN** le calendrier de l'éditeur ouvert sur janvier 2020, son premier mois
- **WHEN** l'utilisateur appuie sur la flèche du mois précédent
- **THEN** la flèche garde l'échelle 1

#### Scenario: Bouton désactivé
- **GIVEN** la relance de la lecture d'un import est en cours, ses actions désactivées
- **WHEN** l'utilisateur appuie sur « Relancer la lecture » ou « Ouvrir l'écran de correction vide »
- **THEN** le bouton touché garde l'échelle 1

#### Scenario: Rangée des imports à vérifier
- **GIVEN** deux imports prêts à vérifier
- **WHEN** l'utilisateur appuie sur la rangée « 2 imports à vérifier » de l'accueil
- **THEN** la rangée passe à l'opacité 0,6 en 150 ms

#### Scenario: Lien texte
- **WHEN** l'utilisateur appuie sur le lien de retour « Rounds », sur « Coups à donner » ou sur « Se déconnecter »
- **THEN** le lien passe à l'opacité 0,6 en 150 ms, puis revient à 1 en 150 ms quand il relâche

#### Scenario: Lien dans un texte ou un message
- **WHEN** l'utilisateur appuie sur la rating de la page Coups, sur celle de la page d'un round, sur « Voir le round existant », sur « Saisie manuelle » d'un message d'import ou sur la ligne de version quand elle est un lien
- **THEN** le lien passe à l'opacité 0,6 en 150 ms, et le texte qui l'entoure ne change pas

#### Scenario: Action dessinée comme un lien
- **WHEN** l'utilisateur appuie sur « Modifier » d'un joueur ou d'un round, sur la croix d'un alias, sur « Retirer la rating » ou sur « Supprimer » d'un round
- **THEN** l'élément passe à l'opacité 0,6 en 150 ms

#### Scenario: Ligne d'un joueur de la page Coups
- **GIVEN** la page Coups avec Gab, qui a un index, et Tom, sans index
- **WHEN** l'utilisateur appuie sur la ligne de Gab, puis sur celle de Tom
- **THEN** celle de Gab passe à l'opacité 0,6, et celle de Tom, désactivée, ne change pas

## MODIFIED Requirements

### Requirement: Navigation entre sections sur téléphone
Le système SHALL afficher quatre sections (Rounds, Handicaps, Parcours, Joueurs) dans une barre flottante en bas de l'écran, suivie du bouton Importer. La barre fait 60 px de haut, à 16 px des bords et 28 px au-dessus du bas de la zone sûre, fond `oklch(0.215 0.007 260)`, filet `oklch(0.29 0.008 260)`, rayon 999 px. Chaque onglet a son icône et son nom accessible ; seul l'onglet courant montre son libellé. La barre MUST NOT masquer le contenu de la page.

#### Scenario: Toutes les sections visibles à 320 px
- **WHEN** l'utilisateur ouvre `/handicaps` sur un écran de 320 px de large
- **THEN** les quatre onglets « Rounds », « Handicaps », « Parcours », « Joueurs » et le bouton « Importer » sont entièrement visibles, chacun de 44 px de haut au moins, et le libellé « Handicaps » est affiché en entier

#### Scenario: Libellé « Parcours » à 320 px
- **WHEN** l'utilisateur ouvre `/courses` sur un écran de 320 px de large
- **THEN** le libellé « Parcours » est affiché en entier, et la barre et le bouton « Importer » tiennent entre les marges de 16 px

#### Scenario: Plus d'onglet Coups
- **WHEN** l'utilisateur ouvre n'importe quelle page de section
- **THEN** la barre ne contient aucun lien nommé « Coups » ni aucun lien vers `/strokes`

#### Scenario: Bas de page atteignable
- **WHEN** l'utilisateur fait défiler une page jusqu'en bas sur téléphone
- **THEN** la ligne de version, dernier élément de la page, s'affiche au-dessus de la barre flottante, sans être recouverte, la page ayant une marge basse de 108 px plus la zone sûre

#### Scenario: Ordinateur
- **WHEN** l'utilisateur ouvre l'application sur un écran de 1024 px de large
- **THEN** la même barre flottante est en bas de la colonne centrée, et aucune navigation n'est en haut

### Requirement: Feuille de confirmation
Une action à confirmer SHALL ouvrir une feuille montant du bas de l'écran sur un voile `rgba(0, 0, 0, 0.6)` : fond `oklch(0.185 0.007 260)`, filet du haut `oklch(0.29 0.008 260)`, ombre superposée, coins du haut de 22 px, marges 24 px 20 px 34 px, titre en Geist 600, 20 px, texte en Geist 400, 14 px, puis le bouton d'action et « Annuler », de 52 px chacun. Toucher le voile MUST fermer la feuille sans rien faire. À l'ouverture, le focus MUST aller sur « Annuler », jamais sur l'action destructive.

#### Scenario: Voile touché
- **WHEN** l'utilisateur ouvre la feuille de suppression d'un round puis touche le voile
- **THEN** la feuille se ferme et le round reste

#### Scenario: Échap
- **WHEN** l'utilisateur ouvre la feuille au clavier puis appuie sur Échap
- **THEN** la feuille se ferme et le focus revient sur « Supprimer » de la rangée du haut

#### Scenario: Focus initial sur « Annuler »
- **WHEN** l'utilisateur ouvre au clavier la feuille de suppression d'un round puis appuie sur Entrée
- **THEN** la feuille se ferme et le round reste

#### Scenario: Surface de la feuille
- **WHEN** la feuille de suppression d'un round s'ouvre
- **THEN** son fond est `oklch(0.185 0.007 260)`, son filet du haut `oklch(0.29 0.008 260)` et elle porte l'ombre `inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 0 48px rgba(0, 0, 0, 0.6)`

### Requirement: Libellé de section
Une liste ou un groupe de champs SHALL être introduit par un libellé de section : Geist Mono 500, 11 px, approche 0,08 em, capitales, gris `oklch(0.68 0.01 260)`, 8 px au-dessus de la carte qui porte la liste, sans filet ; une valeur à droite (compte, unité) prend le même style.

#### Scenario: Imports
- **GIVEN** un import
- **WHEN** l'utilisateur ouvre `/import`
- **THEN** la liste est introduite par « IMPORTS » à gauche et « 1 » à droite, 8 px au-dessus de la carte qui porte la ligne de l'import, et le libellé n'a pas de filet

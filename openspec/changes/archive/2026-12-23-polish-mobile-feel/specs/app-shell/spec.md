# Spec Delta

## ADDED Requirements

### Requirement: Zone de toucher plus grande que le dessin
Sous 768 px de large, un lien ou un bouton dessiné à moins de 44 px de haut SHALL répondre au toucher sur 44 px de haut, et sur 44 px de large au moins, sans changer de taille à l'écran. Deux zones voisines MUST NOT se recouvrir. Un lien écrit dans une phrase, comme « Saisie manuelle » d'un message d'import, n'est pas visé. Les jours du calendrier de l'éditeur non plus : ils font 44 px dès 348 px de large et se réduisent en dessous pour que la semaine tienne dans l'écran.

#### Scenario: Retrait d'un alias
- **GIVEN** la croix de l'alias « MANU », dessinée dans 24 px
- **WHEN** l'utilisateur touche 18 px au-dessus du centre de la croix
- **THEN** l'alias est retiré

#### Scenario: Alias sur deux rangées
- **GIVEN** un joueur dont les alias occupent deux rangées à 320 px
- **WHEN** l'utilisateur touche entre deux croix placées l'une sous l'autre
- **THEN** seule la croix la plus proche répond

#### Scenario: « Modifier » sous les alias
- **GIVEN** un joueur dont les alias prennent toute la largeur à 320 px, « Modifier » passé à la ligne sous une croix
- **WHEN** l'utilisateur touche entre cette croix et « Modifier »
- **THEN** seul l'élément le plus proche répond

#### Scenario: Liens d'un parcours
- **WHEN** la page Parcours s'affiche à 390 px
- **THEN** « Relancer la recherche », « Retirer la rating » et « Carte SGT » restent dessinés sur 40 px et répondent sur 44 px

#### Scenario: Liens de rating et « Modifier »
- **WHEN** l'utilisateur touche 20 px sous le centre de « Modifier » d'un joueur, du lien de rating de la page Coups ou de celui de la page d'un round
- **THEN** l'élément visé répond

#### Scenario: Lien vers le round existant
- **GIVEN** l'avertissement « Ce round semble déjà enregistré » dans l'éditeur
- **WHEN** l'utilisateur touche 20 px sous le centre de « Voir le round existant »
- **THEN** ce lien répond, et « Enregistrer quand même », dessous, ne répond pas

#### Scenario: Sélecteur de mode
- **GIVEN** la page Coups en mode « Écart », chaque position dessinée sur 42 px
- **WHEN** l'utilisateur touche juste au-dessus de la position « Complet », à moins de 1 px de son bord
- **THEN** le mode « Complet » est choisi

#### Scenario: Flèches du calendrier à 320 px
- **WHEN** le calendrier de l'éditeur s'ouvre à 320 px
- **THEN** « Aller au mois précédent » et « Aller au mois suivant » restent dessinés sur 40 px et répondent sur 44 px, en hauteur comme en largeur

### Requirement: Gestes du système sur les contrôles
Un double toucher sur un lien, un bouton, un champ ou une case MUST NOT zoomer la page. Un appui long sur un bouton, un onglet de la barre ou une case MUST NOT sélectionner son texte. Le zoom à deux doigts et la sélection du contenu (noms, parcours, scores, messages d'erreur) restent possibles. Les effets de survol MUST NOT s'appliquer à un écran tactile.

#### Scenario: Deux touchers rapides
- **WHEN** l'utilisateur touche deux fois de suite la flèche du mois précédent du calendrier
- **THEN** le calendrier recule de deux mois et la page ne zoome pas

#### Scenario: Appui long sur un bouton
- **WHEN** l'utilisateur garde le doigt sur « Modifier » d'un joueur
- **THEN** le mot n'est pas sélectionné

#### Scenario: Contenu copiable
- **WHEN** l'utilisateur garde le doigt sur le titre d'un round
- **THEN** le nom du parcours peut être sélectionné et copié

#### Scenario: Zoom à deux doigts
- **WHEN** l'utilisateur écarte deux doigts sur la carte de score
- **THEN** la page zoome

#### Scenario: Tuile touchée
- **WHEN** l'utilisateur touche « Choisir une photo » sur un téléphone, puis revient sans choisir
- **THEN** la tuile a son fond de repos

### Requirement: Saisie des noms sans correction automatique
Les champs d'un nom de joueur, d'un alias, d'un parcours et de tees SHALL demander au clavier du téléphone de ne pas corriger ni souligner le texte.

#### Scenario: Nom absent du dictionnaire
- **WHEN** l'utilisateur tape « Manu » puis une espace dans « Nouveau joueur » sur iPhone
- **THEN** le champ contient toujours « Manu »

### Requirement: Largeur de page stable sur ordinateur
Avec une barre de défilement toujours visible, la colonne de la page SHALL garder la même position horizontale, que la page défile ou non et qu'une feuille soit ouverte ou non.

#### Scenario: Page courte puis longue
- **GIVEN** un ordinateur dont les barres de défilement sont toujours visibles, à 1440 px
- **WHEN** l'utilisateur passe de la page Coups, sans défilement, à la page Parcours, puis ouvre une feuille de suppression depuis un round
- **THEN** le bord gauche de la colonne ne bouge pas

## MODIFIED Requirements

### Requirement: Navigation entre sections sur téléphone
Le système SHALL afficher quatre sections (Rounds, Handicaps, Parcours, Joueurs) dans une barre flottante en bas de l'écran, suivie du bouton Importer. La barre fait 60 px de haut, à 16 px des bords et 28 px au-dessus du bas de la zone sûre, fond `oklch(0.2 0.006 260)`, filet `oklch(0.27 0.008 260)`, rayon 999 px. Chaque onglet a son icône et son nom accessible ; seul l'onglet courant montre son libellé. La barre MUST NOT masquer le contenu de la page.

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
- **GIVEN** aucun bandeau « Hors ligne » n'est affiché
- **WHEN** l'utilisateur fait défiler une page jusqu'en bas sur téléphone
- **THEN** la ligne de version, dernier élément de la page, s'affiche au-dessus de la barre flottante, sans être recouverte, la page ayant une marge basse de 108 px plus la zone sûre

#### Scenario: Bas de page avec le bandeau « Hors ligne »
- **GIVEN** la pilule « Hors ligne » (spec `offline-mode`) est affichée au-dessus de la barre flottante, sur une ou deux lignes
- **WHEN** l'utilisateur fait défiler la page jusqu'en bas sur téléphone, puis touche la ligne de version
- **THEN** la pilule peut recouvrir la ligne de version, et elle seule ; le toucher passe au travers et atteint la ligne, qui se lit de nouveau dès que la pilule disparaît

#### Scenario: Bas de page avec le bandeau, écran large
- **GIVEN** la pilule « Hors ligne » est affichée sur l'accueil, à 844 px de large
- **WHEN** l'utilisateur fait défiler la page jusqu'en bas
- **THEN** la ligne de version fait 44 px de haut, et la pilule ne recouvre rien de ce qui la précède

#### Scenario: Ordinateur
- **WHEN** l'utilisateur ouvre l'application sur un écran de 1024 px de large
- **THEN** la même barre flottante est en bas de la colonne centrée, et aucune navigation n'est en haut

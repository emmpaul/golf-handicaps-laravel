# Spec Delta

## ADDED Requirements

### Requirement: Accueil sans joueur
Quand le groupe n'a aucun joueur, la page d'accueil SHALL afficher « Aucun joueur. » sous « INDEX », puis un lien « Ajouter un joueur » qui ouvre la page Joueurs, où le champ d'ajout est déjà affiché. Dès le premier joueur, ni ce texte ni ce lien ne s'affichent.

#### Scenario: Groupe vide
- **GIVEN** une base sans joueur ni round
- **WHEN** l'utilisateur ouvre l'accueil
- **THEN** sous « INDEX », la page montre « Aucun joueur. » et le lien « Ajouter un joueur », d'une zone de toucher de 44 px de haut au moins

#### Scenario: Vers la page Joueurs
- **GIVEN** une base sans joueur
- **WHEN** l'utilisateur touche « Ajouter un joueur » sur l'accueil
- **THEN** la page Joueurs s'ouvre, avec le champ « Nouveau joueur » et le bouton « Ajouter »

#### Scenario: Premier joueur ajouté
- **GIVEN** le seul joueur Gab, sans round
- **WHEN** l'utilisateur ouvre l'accueil
- **THEN** la ligne de Gab s'affiche, sans « Aucun joueur. » ni « Ajouter un joueur »

### Requirement: Lignes lisibles du dernier round
Dès 320 px, dans le bloc « DERNIER ROUND », « {brut} − {handicap de jeu} » SHALL tenir sur une ligne, un handicap négatif écrit avec le signe moins typographique. « {brut} · pas encore d'index » passe à la ligne avant qu'un nom soit coupé. Un nom trop long se coupe par « … », et le net reste entier.

#### Scenario: Nom long et nom court
- **GIVEN** le dernier round, avec Papadimitrakopoulos-Konstantinidis à 104 brut et un handicap de jeu de 33, et Jo, sans index, à 131 brut
- **WHEN** l'utilisateur ouvre l'accueil à 320 px
- **THEN** le premier nom finit par « … » à gauche de « 104 − 33 » sur une seule ligne, et « Jo » est entier à gauche de « 131 · pas encore d'index »

#### Scenario: Joueur plus
- **GIVEN** le dernier round, où un joueur au handicap de jeu de −2 joue 70
- **WHEN** l'utilisateur ouvre l'accueil
- **THEN** sa ligne montre « 70 − −2 » et « 72 »

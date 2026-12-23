# Spec Delta

## ADDED Requirements

### Requirement: Page Joueurs sans joueur
Quand le groupe n'a aucun joueur, la page Joueurs SHALL afficher « Aucun joueur. » à la place de la liste, sous le champ « Nouveau joueur » et le bouton « Ajouter ».

#### Scenario: Groupe vide
- **GIVEN** une base sans joueur
- **WHEN** l'utilisateur ouvre `/players`
- **THEN** la page montre le champ « Nouveau joueur », « Ajouter », puis « Aucun joueur. »

#### Scenario: Premier joueur ajouté
- **GIVEN** la page Joueurs d'un groupe vide
- **WHEN** l'utilisateur ajoute « Alex »
- **THEN** la ligne d'Alex remplace « Aucun joueur. »

### Requirement: Alias long
Sur la page Joueurs, un alias SHALL se lire en entier dès 320 px : trop long pour une ligne, il passe à la ligne dans sa pastille, qui grandit sans sortir de l'écran. Le bouton de retrait MUST rester visible à sa droite.

#### Scenario: Alias de 47 caractères sans espace
- **GIVEN** un joueur dont l'alias est « PAPADIMITRAKOPOULOSKONSTANTINIDISVERYLONGHANDLE »
- **WHEN** l'utilisateur ouvre `/players` à 390 puis 320 px
- **THEN** l'alias se lit en entier, et son bouton de retrait est dans l'écran et retire l'alias au toucher

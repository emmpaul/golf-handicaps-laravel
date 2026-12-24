# Spec Delta

## ADDED Requirements

### Requirement: Cases quittées au retrait d'une ligne
Quand l'éditeur ne marque une case vide qu'une fois quittée, une case quittée SHALL rester attachée à sa ligne de joueur, quelle que soit la place de cette ligne sur la carte. Retirer une ligne MUST NOT mettre en erreur une case vide d'une autre ligne que l'utilisateur n'a pas quittée, ni ôter l'erreur d'une case qu'il a quittée vide. Une ligne ajoutée après un retrait SHALL s'afficher sans case en erreur.

#### Scenario: Ligne quittée puis retirée
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté vide le trou 3 de la ligne 1 sans entrer dans la ligne 2
- **WHEN** il retire la ligne 1
- **THEN** la ligne qui reste, devenue la ligne 1, n'a aucune case en erreur

#### Scenario: Erreur gardée par la ligne qui reste
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté vide le trou 3 de la ligne 2 sans entrer dans la ligne 1
- **WHEN** il retire la ligne 1
- **THEN** le trou 3 de la ligne qui reste, devenue la ligne 1, est toujours en erreur, et c'est sa seule case en erreur

#### Scenario: Ligne ajoutée après un retrait
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté vide le trou 3 de la ligne 2
- **WHEN** il retire la ligne 2, puis en ajoute une
- **THEN** la nouvelle ligne 2 n'a aucune case en erreur

#### Scenario: Liste du joueur quittée puis ligne retirée
- **GIVEN** une saisie manuelle à 2 lignes, où l'utilisateur a quitté la liste « Joueur de la ligne 1 » sans choisir de joueur, et n'est pas entré dans la ligne 2
- **WHEN** il retire la ligne 1
- **THEN** la liste de la ligne qui reste n'est pas annoncée en erreur

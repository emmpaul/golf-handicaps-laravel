# Spec Delta

## MODIFIED Requirements

### Requirement: Démonstration sur une base vide seulement
Le jeu de démonstration MUST refuser de s'écrire sur une base qui contient déjà un joueur, un round ou un import, sans rien écrire.

#### Scenario: Base déjà remplie
- **GIVEN** une base qui contient le joueur Gab
- **WHEN** on lance le seeder de démonstration seul, sans recréer la base
- **THEN** il échoue avec un message qui le dit, et la base ne change pas

#### Scenario: Import déjà présent
- **GIVEN** une base sans joueur ni round, qui contient un import avec sa photo
- **WHEN** on lance le seeder de démonstration
- **THEN** il échoue avec un message qui le dit, la base ne change pas et la photo reste sur le disque

## ADDED Requirements

### Requirement: Photos gardées par un seeder lancé seul
Un seeder de démonstration qui vide un dossier de photos MUST refuser de s'exécuter quand la base contient déjà des rounds, pour les photos des rounds, ou des imports, pour celles des imports, même lancé seul. Il SHALL échouer avec un message qui renvoie à `make demo`, sans effacer de photo ni rien écrire.

#### Scenario: Rounds de démonstration lancés seuls
- **GIVEN** une base de développement avec Gab, Manu, Sean et un round qui a une photo
- **WHEN** on lance seul le seeder des rounds de démonstration
- **THEN** il échoue avec un message qui renvoie à `make demo`, la photo reste sur le disque et la base a toujours un seul round

#### Scenario: Imports de démonstration lancés seuls
- **GIVEN** une base de développement avec un import qui a une photo
- **WHEN** on lance seul le seeder des imports de démonstration
- **THEN** il échoue avec un message qui renvoie à `make demo`, la photo reste sur le disque, et ni import ni usage de l'IA n'est ajouté

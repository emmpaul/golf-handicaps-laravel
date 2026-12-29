# Spec Delta

## ADDED Requirements

### Requirement: Fondu des cases de l'éditeur
Toutes les cases de l'éditeur de round (par, index, coups, totaux lus et distances) SHALL passer à l'ambre par le même fondu de 150 ms, fond et bordure, quand elles deviennent une erreur, et en revenir de même. Sous mouvement réduit, le changement MUST être immédiat. Une case déjà en erreur à l'ouverture MUST être ambre d'emblée. L'accès reste celui de l'éditeur : sans session du code d'accès, il mène à `/login`.

#### Scenario: Distance qui devient une erreur
- **GIVEN** l'éditeur d'un round enregistré, bloc « Distances » ouvert, sans problème
- **WHEN** l'utilisateur écrit 1200 à la distance du trou 3 et quitte la case
- **THEN** le fond et la bordure de cette case passent à l'ambre en fondu de 150 ms, comme ceux d'une case de score

#### Scenario: Distance corrigée
- **GIVEN** la distance du trou 3 en ambre, à 1200
- **WHEN** l'utilisateur la remplace par 200
- **THEN** la case reprend son fond et sa bordure ordinaires en fondu de 150 ms

#### Scenario: Case de la grille qui devient une erreur
- **GIVEN** l'éditeur d'un round enregistré, sans problème
- **WHEN** l'utilisateur écrit 6 au par du trou 3 et quitte la case
- **THEN** le fond et la bordure de cette case passent à l'ambre en fondu de 150 ms

#### Scenario: Case en erreur sous mouvement réduit
- **GIVEN** un appareil réglé sur le mouvement réduit, et l'éditeur d'un round, bloc « Distances » ouvert
- **WHEN** l'utilisateur écrit 1200 à la distance du trou 3 et quitte la case
- **THEN** la case est ambre aussitôt, sans fondu

#### Scenario: Case déjà en erreur à l'ouverture
- **GIVEN** un import lu avec une distance de 1200 au trou 3
- **WHEN** l'utilisateur ouvre son écran de vérification
- **THEN** le bloc « Distances » est ouvert et la case du trou 3 est ambre d'emblée, sans fondu depuis le fond ordinaire

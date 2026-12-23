# Spec Delta

## ADDED Requirements

### Requirement: Noms longs dans les résultats SGT
Dès 320 px, sur la page Parcours, le nom d'un tee, celui d'un parcours SGT et son lieu SHALL se lire en entier, sur plusieurs lignes et à l'intérieur d'un mot s'il le faut. Une rating et son slope (« 77,1 / 155 ») MUST rester sur une même ligne.

#### Scenario: Lieu sans espace
- **GIVEN** un candidat situé à « Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales »
- **WHEN** l'utilisateur ouvre `/courses` à 320 px
- **THEN** le lieu se lit en entier, et « Carte SGT » et « Choisir » sont dans l'écran

#### Scenario: Tee au nom long
- **GIVEN** un tee lu « Championship/Tournament Men Combo Blue-White » à 77,1 / 155
- **WHEN** l'utilisateur ouvre `/courses` à 320 px
- **THEN** le nom du tee passe à la ligne et « 77,1 / 155 » tient sur une ligne

#### Scenario: Proposition au nom long
- **GIVEN** une proposition du tee « Championship/Tournament Men Combo » à 77,1 / 155
- **WHEN** l'utilisateur ouvre `/courses` à 320 px
- **THEN** « 77,1 / 155 » tient sur une ligne et « Confirmer » est dans l'écran

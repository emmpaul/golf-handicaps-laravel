## MODIFIED Requirements

### Requirement: Jeu de démonstration
`make demo` SHALL recréer la base de développement et écrire le jeu de démonstration complet : les joueurs de développement, le round de référence `IMG_3064` avec sa photo, et au moins 20 autres rounds répartis sur au moins trois parcours et plusieurs mois, de 1 à 4 joueurs. Deux lancements MUST produire les mêmes parcours, dates et scores, quels que soient les autres tirages au hasard faits par le même processus.

#### Scenario: Écrans remplis
- **WHEN** on lance `make demo` puis qu'on ouvre `/rounds` et `/players`
- **THEN** la liste montre au moins 21 rounds, dont le round de référence avec sa photo, et la page Joueurs montre Gab, Manu et Sean

#### Scenario: Jeu déterministe
- **WHEN** on lance `make demo` deux fois
- **THEN** les deux bases ont les mêmes rounds (parcours, tees, date, joueurs et scores)

#### Scenario: Autre tirage pendant l'écriture
- **GIVEN** un générateur de données fictives libéré pendant l'écriture des rounds, ce qui remet au hasard l'état aléatoire du processus
- **WHEN** le jeu de démonstration s'écrit
- **THEN** le deuxième round le plus récent reste celui du 15 octobre 2026 à CALA NOVA / White, avec Manu 95, Gab 75 et Sean 89

#### Scenario: Rounds cohérents
- **WHEN** on lance `make demo`
- **THEN** chaque round écrit passe les contrôles de cohérence de la saisie manuelle

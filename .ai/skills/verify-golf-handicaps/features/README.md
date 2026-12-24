# Carte des fonctionnalités

Un fichier par fonctionnalité, du point de vue d'un joueur : ce qu'elle est, comment l'atteindre, comment la piloter et quel état la prouve. Un changement qui ajoute ou modifie une page met à jour le fichier concerné ; `tests/Feature/VerificationMapTest.php` nomme toute page absente.

| Fichier                                          | Ce qu'on y prouve                                                           | Pages                                                                                  |
| ------------------------------------------------ | --------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| [access.md](access.md)                           | Code d'accès, accueil, barre d'onglets                                      | `/login`, `/`                                                                          |
| [rounds.md](rounds.md)                           | Liste, page d'un round, saisie, modification, suppression, partie virtuelle | `/rounds`, `/rounds/new`, `/rounds/compare`, `/rounds/{round}`, `/rounds/{round}/edit` |
| [scorecard-import.md](scorecard-import.md)       | Photo d'une carte, vérification de la lecture                               | `/import`, `/imports/{import}`                                                         |
| [handicaps.md](handicaps.md)                     | Index, historique, calcul de l'index, coups à donner                        | `/handicaps`, `/handicaps/calcul`, `/strokes`                                          |
| [courses-and-players.md](courses-and-players.md) | Ratings des parcours, joueurs et alias                                      | `/courses`, `/players`                                                                 |

`drive` abrège `node .ai/skills/verify-golf-handicaps/scripts/drive.ts`. Les parcours partent d'une session ouverte par `drive login` et du jeu de `make demo` : les noms, dates et scores cités sont les siens.

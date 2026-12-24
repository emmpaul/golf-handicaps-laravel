# Spec Delta

## MODIFIED Requirements

### Requirement: Attentes des joueurs et des rounds
Le système SHALL afficher l'indicateur d'attente pendant l'ajout ou le renommage d'un joueur (« Enregistrement du joueur… ») et pendant la suppression d'un round (« Suppression du round… »), et désactiver le bouton qui l'a déclenchée jusqu'à la réponse. Sur la page Joueurs, tous les boutons d'envoi MUST l'être aussi (spec `players`, « Une écriture à la fois sur la page Joueurs »).

#### Scenario: Ajout d'un joueur
- **WHEN** l'utilisateur ajoute le joueur « Alex » et que la réponse n'est pas arrivée
- **THEN** la page Joueurs affiche « Enregistrement du joueur… » et le bouton d'ajout est désactivé

#### Scenario: Suppression d'un round
- **WHEN** l'utilisateur confirme la suppression d'un round et que la réponse n'est pas arrivée
- **THEN** la boîte de confirmation affiche « Suppression du round… »

### Requirement: Attentes de la suppression d'un import
Le système SHALL afficher l'indicateur d'attente « Suppression de l’import… » dans la boîte de confirmation pendant la suppression d'un import, et désactiver ses boutons jusqu'à la réponse. Dans la liste, les actions que désigne la spec `scorecard-import`, « Une relance ou une suppression à la fois », MUST l'être aussi.

#### Scenario: Suppression en cours
- **WHEN** l'utilisateur confirme la suppression d'un import et que la réponse n'est pas arrivée
- **THEN** la boîte de confirmation affiche « Suppression de l’import… »

### Requirement: Attente de la relance d'une lecture
Dans la liste des imports, le système SHALL afficher l'indicateur d'attente « Relance de la lecture… » sur la ligne de l'import dont la relance est envoyée, et désactiver ses actions jusqu'à la réponse. Les autres imports n'affichent aucune attente, et leurs actions « Relancer la lecture » et « Supprimer » MUST être désactivées jusqu'à la réponse (spec `scorecard-import`, « Une relance ou une suppression à la fois »).

#### Scenario: Relance en cours
- **WHEN** l'utilisateur touche « Relancer la lecture » sur un import en « Échec » et que la réponse n'est pas arrivée
- **THEN** la ligne de cet import affiche « Relance de la lecture… », et ses actions « Relancer la lecture », « Ouvrir l'écran de correction vide » et « Supprimer » sont désactivées

#### Scenario: Autre import pendant une relance
- **GIVEN** deux imports en « Échec »
- **WHEN** l'utilisateur touche « Relancer la lecture » sur le premier et que la réponse n'est pas arrivée
- **THEN** la ligne du second n'affiche aucune attente, et son « Ouvrir l'écran de correction vide » reste actif

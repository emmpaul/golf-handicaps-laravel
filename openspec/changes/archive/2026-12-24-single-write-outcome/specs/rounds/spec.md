# Spec Delta

## ADDED Requirements

### Requirement: Une écriture à la fois dans l'éditeur
Dans l'éditeur de round, pendant l'enregistrement du round ou la création d'un joueur, « Enregistrer », « Enregistrer quand même » et tous les boutons « Créer » MUST être désactivés, et Entrée dans le nom d'un nouveau joueur n'envoie rien. Les cases et les champs SHALL rester modifiables. Cette attente finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Création touchée pendant l'enregistrement
- **GIVEN** la carte de référence dans l'éditeur, « Nouveau joueur… » choisi sur la ligne 1 et « Julien » tapé
- **WHEN** l'utilisateur touche « Enregistrer », puis appuie sur Entrée dans le nom avant la réponse
- **THEN** seul l'enregistrement du round est parti, « Créer » est désactivé, et le nom se modifie toujours

#### Scenario: Enregistrement touché pendant une création
- **GIVEN** la carte de référence dans l'éditeur, « Nouveau joueur… » choisi sur la ligne 1 et « Julien » tapé
- **WHEN** l'utilisateur touche « Créer » et que la réponse n'est pas arrivée
- **THEN** « Enregistrer » est désactivé sans afficher « Enregistrement du round… », et le trou 1 de la ligne 2 se modifie toujours

#### Scenario: Doublon affiché pendant une création
- **GIVEN** « Ce round semble déjà enregistré » affiché, et « Nouveau joueur… » choisi sur la ligne 1
- **WHEN** l'utilisateur touche « Créer » et que la réponse n'est pas arrivée
- **THEN** « Enregistrer quand même » est désactivé

#### Scenario: Deux joueurs à créer
- **GIVEN** « Nouveau joueur… » choisi sur les lignes 1 et 2, avec « Julien » et « Zoé »
- **WHEN** l'utilisateur touche « Créer » sur la ligne 1 et que la réponse n'est pas arrivée
- **THEN** les deux boutons « Créer » sont désactivés, et « Création du joueur… » ne s'affiche qu'à côté de la ligne 1

#### Scenario: Création refusée
- **GIVEN** la carte de référence dans l'éditeur, et la création de « gab » depuis la ligne 1, sans réponse
- **WHEN** le serveur refuse avec « Ce joueur existe déjà »
- **THEN** « Créer » et « Enregistrer » redeviennent actifs, et « gab » reste dans le champ

#### Scenario: Enregistrement sans réponse du serveur
- **GIVEN** l'enregistrement de la carte de référence, sans réponse, et « Julien » tapé sur la ligne 1
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** « Enregistrer » et « Créer » redeviennent actifs, et la carte et « Julien » restent à l'écran

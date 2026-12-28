# Spec Delta

## ADDED Requirements

### Requirement: Nom de joueur d'une autre forme
Un nom de joueur envoyé sous une autre forme qu'un texte SHALL être refusé par une erreur de validation sur le nom, à l'ajout comme au renommage, sans erreur du serveur et sans rien écrire.

#### Scenario: Ajout avec une liste de noms
- **GIVEN** une session ouverte
- **WHEN** un client qui demande du JSON envoie un ajout de joueur dont le nom est la liste « Gab »
- **THEN** le système répond 422 avec une erreur sur le nom, et aucun joueur n'est créé

#### Scenario: Renommage avec une liste de noms
- **GIVEN** une session ouverte et le joueur Manu
- **WHEN** un client qui demande du JSON renomme Manu avec la liste « Gab »
- **THEN** le système répond 422 avec une erreur sur le nom, et Manu garde son nom

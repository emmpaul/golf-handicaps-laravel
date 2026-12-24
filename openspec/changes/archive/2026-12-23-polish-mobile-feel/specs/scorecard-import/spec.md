# Spec Delta

## ADDED Requirements

### Requirement: Miniature d'une photo introuvable
Quand la photo d'un import ou d'une photo en attente d'envoi ne se charge pas, sa ligne SHALL garder un cadre vide de la même taille, sans l'icône d'image brisée du navigateur. L'état et les actions de la ligne ne changent pas.

#### Scenario: Photo absente du serveur
- **GIVEN** un import « À VÉRIFIER » dont la photo renvoie une erreur 404
- **WHEN** l'utilisateur ouvre la page Importer
- **THEN** la ligne montre un cadre vide de 56 × 42 px, la date, « À VÉRIFIER » et « Vérifier »

#### Scenario: Photo présente
- **WHEN** l'utilisateur ouvre la page Importer avec un import dont la photo existe
- **THEN** la miniature s'affiche dans le même cadre

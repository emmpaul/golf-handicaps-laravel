# Spec Delta

## ADDED Requirements

### Requirement: Pages sans rendu côté serveur
L'application SHALL rendre ses pages dans le navigateur seulement. Servir une page MUST NOT déclencher de requête de rendu vers le serveur de développement ni vers un autre serveur, que `make dev` tourne ou non.

#### Scenario: Page ouverte pendant le développement
- **GIVEN** `make dev` tourne et `public/hot` existe
- **WHEN** un visiteur sans session ouvre `/login`
- **THEN** la page répond 200 et l'application n'a envoyé aucune requête de rendu au serveur de développement

#### Scenario: Tests backend lancés pendant le développement
- **GIVEN** `make dev` tourne et `public/hot` existe
- **WHEN** on lance `make test-backend`
- **THEN** aucun test n'échoue à cause d'une requête de rendu envoyée au serveur de développement

#### Scenario: Serveur de développement interrompu
- **GIVEN** un `make dev` interrompu a laissé `public/hot`, et son serveur ne répond plus
- **WHEN** un visiteur ouvre `/login`
- **THEN** le serveur répond 200 sans avoir tenté de joindre le serveur de développement

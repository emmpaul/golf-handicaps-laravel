# Spec Delta

## ADDED Requirements

### Requirement: Polices conservées pendant les tests frontend
Une exécution des tests frontend, réussie ou non, MUST NOT retirer les polices de l'application servie par `make dev`. La page SHALL garder Geist et Geist Mono au rechargement suivant, sans relancer `make dev`.

#### Scenario: Tests lancés pendant le développement
- **GIVEN** `make dev` tourne et `/login` déclare cinq fichiers de police : Geist 400, 500 et 600, Geist Mono 500 et 600
- **WHEN** on lance `make test-frontend` jusqu'à son terme, puis qu'on recharge `/login`
- **THEN** la page déclare et précharge les cinq mêmes fichiers

#### Scenario: Tests en échec
- **GIVEN** `make dev` tourne et un test frontend échoue
- **WHEN** `make test-frontend` sort en erreur, puis qu'on recharge `/login`
- **THEN** la page déclare et précharge les cinq mêmes fichiers

#### Scenario: Arrêt de Vite après des tests
- **GIVEN** `make dev` tourne et `make test-frontend` est allé à son terme
- **WHEN** on lance `make dev-stop`, puis `make build`, et qu'on recharge `/login`
- **THEN** la page charge les cinq polices compilées, sans adresse du serveur de développement

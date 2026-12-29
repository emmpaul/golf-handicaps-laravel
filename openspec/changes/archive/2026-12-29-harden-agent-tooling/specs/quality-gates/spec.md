# Spec Delta

## MODIFIED Requirements

### Requirement: Tests frontend
`make test-frontend` SHALL lancer les tests Vitest des dossiers `resources/js`, `.sandcastle` et `.ai/skills` sous le fuseau `America/Montreal`, quel que soit le fuseau du poste ou du runner. `FILES=` et `JUNIT=` se comportent comme pour le backend.

#### Scenario: Poste réglé sur un autre fuseau
- **WHEN** le poste est réglé sur `Europe/Paris` et qu'on lance `make test-frontend`
- **THEN** les tests lisent l'instant `2026-11-02T04:30:00Z` à 23 h 30, heure de Montréal

#### Scenario: Test du pipeline
- **WHEN** un test sous `.sandcastle` échoue et qu'on lance `make check`
- **THEN** l'étape `test-frontend` est rouge, sans qu'aucune session d'agent ait été lancée

#### Scenario: Test d'un script de skill en échec
- **WHEN** un test sous `.ai/skills` échoue et qu'on lance `make check`
- **THEN** `make check` échoue en nommant l'étape `test-frontend`

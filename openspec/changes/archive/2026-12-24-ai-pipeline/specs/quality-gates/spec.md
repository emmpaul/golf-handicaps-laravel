# Spec Delta

## MODIFIED Requirements

### Requirement: Tests frontend
`make test-frontend` SHALL lancer les tests Vitest des dossiers `resources/js` et `.sandcastle` sous le fuseau `America/Montreal`, quel que soit le fuseau du poste ou du runner. `FILES=` et `JUNIT=` se comportent comme pour le backend.

#### Scenario: Poste réglé sur un autre fuseau
- **WHEN** le poste est réglé sur `Europe/Paris` et qu'on lance `make test-frontend`
- **THEN** les tests lisent l'instant `2026-11-02T04:30:00Z` à 23 h 30, heure de Montréal

#### Scenario: Test du pipeline
- **WHEN** un test sous `.sandcastle` échoue et qu'on lance `make check`
- **THEN** l'étape `test-frontend` est rouge, sans qu'aucune session d'agent ait été lancée

### Requirement: Analyse statique et duplication
`make analyse` SHALL lancer Larastan au niveau 8 sur `app/`, `bootstrap/app.php`, `config/`, `database/` et `routes/`. `make duplicates` SHALL échouer dès qu'un bloc dupliqué est trouvé dans le code PHP ou TypeScript du projet, pipeline IA compris (seuil 0), hors exclusions nommées.

#### Scenario: Bloc dupliqué
- **WHEN** deux fonctions TypeScript de `resources/js` partagent plus de 70 jetons identiques
- **THEN** `make duplicates` échoue en nommant les deux emplacements

#### Scenario: Erreur de type PHP
- **WHEN** une méthode de `app/` renvoie `?string` alors que sa signature déclare `string`
- **THEN** `make analyse` échoue en nommant le fichier et la ligne

#### Scenario: Bloc dupliqué dans le pipeline
- **WHEN** deux fonctions de `.sandcastle` partagent plus de 70 jetons identiques
- **THEN** `make duplicates` échoue en nommant les deux emplacements

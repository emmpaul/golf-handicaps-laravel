# Spec Delta

## MODIFIED Requirements

### Requirement: Journal des changements
Le dépôt SHALL tenir un fichier `CHANGELOG.md` en anglais, avec en tête une section `## [Unreleased]` qui reçoit les changements de chaque pull request de code. Toute version autre que `0.0.0` inscrite dans `version.txt` MUST avoir sa section `## [X.Y.Z] - YYYY-MM-DD` dans `CHANGELOG.md`. L'archive des sources de toute version publiée après la 0.5.0 MUST contenir ce fichier.

#### Scenario: Version publiée sans section
- **GIVEN** `version.txt` contient `0.2.0` et `CHANGELOG.md` n'a pas de section `## [0.2.0]`
- **WHEN** on lance `make test-backend`
- **THEN** un test échoue en nommant la version `0.2.0`

#### Scenario: Avant la première version
- **GIVEN** `version.txt` contient `0.0.0` et `CHANGELOG.md` n'a qu'une section `## [Unreleased]`
- **WHEN** on lance `make test-backend`
- **THEN** le test du journal passe

#### Scenario: Archive des sources d'une version
- **GIVEN** `version.txt` contient `0.6.0` et `CHANGELOG.md` a sa section `## [0.6.0]`
- **WHEN** on télécharge l'archive « Source code » de la version au lieu de cloner le dépôt, puis qu'on y lance la suite backend
- **THEN** `CHANGELOG.md` est à la racine de l'archive et le test du journal passe

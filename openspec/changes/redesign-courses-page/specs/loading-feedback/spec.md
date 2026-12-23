# Spec Delta

## MODIFIED Requirements

### Requirement: Attente de la saisie d'une rating
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Enregistrement de la rating… » à côté du parcours dont la rating est envoyée, et désactiver son bouton « Enregistrer » jusqu'à la réponse. Les autres parcours restent utilisables.

#### Scenario: Rating en cours d'enregistrement
- **WHEN** l'utilisateur enregistre 71,4 / 144 pour « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Enregistrement de la rating… » et son bouton « Enregistrer » est désactivé

#### Scenario: Autre parcours
- **GIVEN** la rating de « BETHPAGE BLACK / Red » en cours d'enregistrement
- **WHEN** l'utilisateur ouvre la ligne de « PAYNES VALLEY / Blue »
- **THEN** le bouton « Enregistrer » de « PAYNES VALLEY / Blue » est actif et sa ligne n'affiche aucun indicateur ; celle de « BETHPAGE BLACK / Red » reste ouverte avec le sien

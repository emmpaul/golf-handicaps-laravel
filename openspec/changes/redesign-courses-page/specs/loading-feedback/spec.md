# Spec Delta

## MODIFIED Requirements

### Requirement: Attente de la saisie d'une rating
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Enregistrement de la rating… » à côté du parcours dont la rating est envoyée, et désactiver son bouton « Enregistrer » jusqu'à la réponse. Les autres lignes s'ouvrent et se remplissent, sans indicateur, mais leurs boutons d'envoi MUST rester désactivés jusqu'à la réponse (spec `course-ratings`, « Une écriture à la fois »).

#### Scenario: Rating en cours d'enregistrement
- **WHEN** l'utilisateur enregistre 71,4 / 144 pour « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Enregistrement de la rating… » et son bouton « Enregistrer » est désactivé

#### Scenario: Autre parcours
- **GIVEN** la rating de « BETHPAGE BLACK / Red » en cours d'enregistrement
- **WHEN** l'utilisateur ouvre la ligne de « PAYNES VALLEY / Blue »
- **THEN** cette ligne s'ouvre, ses champs se remplissent, son bouton « Enregistrer » est désactivé jusqu'à la réponse et elle n'affiche aucun indicateur ; celle de « BETHPAGE BLACK / Red » reste ouverte avec le sien

### Requirement: Attente du retrait d'une rating
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Retrait de la rating… » à côté du parcours dont la rating est retirée, et désactiver ses boutons « Enregistrer » et « Retirer la rating » jusqu'à la réponse. Les autres lignes s'ouvrent et se remplissent, sans indicateur, mais leurs boutons d'envoi MUST rester désactivés jusqu'à la réponse (spec `course-ratings`, « Une écriture à la fois »).

#### Scenario: Retrait en cours
- **WHEN** l'utilisateur retire la rating de « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Retrait de la rating… », et ses boutons « Enregistrer » et « Retirer la rating » sont désactivés

### Requirement: Attentes des actions de la recherche
Sur la page Parcours, le système SHALL afficher l'indicateur d'attente « Confirmation de la rating… » à côté du parcours dont une proposition est confirmée ou un tee retenu, et « Relance de la recherche… » à côté du parcours dont la recherche est relancée ou un candidat choisi. Les boutons d'envoi de toutes les lignes MUST être désactivés jusqu'à la réponse (spec `course-ratings`, « Une écriture à la fois ») ; les autres lignes s'ouvrent et se remplissent, sans indicateur.

#### Scenario: Confirmation en cours
- **WHEN** l'utilisateur touche « Confirmer » pour « BETHPAGE BLACK / Red » et que la réponse n'est pas arrivée
- **THEN** la ligne de ce parcours affiche « Confirmation de la rating… » et ses boutons sont désactivés

#### Scenario: Relance en cours
- **GIVEN** « Relancer la recherche » touché pour « PAYNES VALLEY / Blue », sans réponse
- **WHEN** l'utilisateur ouvre la ligne de « BETHPAGE BLACK / Red »
- **THEN** la ligne de « PAYNES VALLEY / Blue » affiche « Relance de la recherche… » ; les boutons d'envoi des deux lignes sont désactivés jusqu'à la réponse, et celle de « BETHPAGE BLACK / Red » n'affiche aucun indicateur

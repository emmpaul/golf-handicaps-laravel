# Spec Delta

## ADDED Requirements

### Requirement: Parcours reconnu dans l'adresse de la partie virtuelle
Le parcours et les tees portés par l'adresse de la page Partie virtuelle SHALL être reconnus comme la liste des parcours connus réunit les rounds : deux écritures réunies en une seule entrée désignent le même parcours. La page montre le parcours tel que la liste l'écrit. Un parcours inconnu ou un texte illisible MUST être ignoré sans erreur : la page s'ouvre sur le premier parcours connu, sans joueur-round choisi.

#### Scenario: Round enregistré sous une autre écriture
- **GIVEN** un round de Gab sur « istanbul / Red » le 2026-10-02 et un de Manu sur « İSTANBUL / Red » le 2026-10-03, que la liste des parcours connus réunit sous « İSTANBUL / Red », et un round sur « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur ouvre la partie virtuelle depuis la page du round du 2026-10-02
- **THEN** la page s'ouvre sur « İSTANBUL / Red », avec Gab et Manu choisis

#### Scenario: Casse et espaces de l'adresse
- **GIVEN** un round de Gab sur « BETHPAGE BLACK / Red », choisi dans l'adresse
- **WHEN** l'adresse demande le parcours «  Bethpage Black  » et les tees « red »
- **THEN** la page s'ouvre sur « BETHPAGE BLACK / Red », avec Gab choisi

#### Scenario: Parcours inconnu
- **GIVEN** un round de Gab sur « BETHPAGE BLACK / Red », choisi dans l'adresse
- **WHEN** l'adresse demande « PEBBLE BEACH / Red », où personne n'a joué
- **THEN** la page s'ouvre sur « BETHPAGE BLACK / Red », sans joueur-round choisi

#### Scenario: Adresse abîmée
- **GIVEN** un round de Gab sur « BETHPAGE BLACK / Red », choisi dans l'adresse
- **WHEN** le parcours ou les tees de l'adresse contiennent un octet qui n'est pas de l'UTF-8 (`course=BETHPAGE%FF`)
- **THEN** la page répond 200 et s'ouvre sur « BETHPAGE BLACK / Red », sans joueur-round choisi

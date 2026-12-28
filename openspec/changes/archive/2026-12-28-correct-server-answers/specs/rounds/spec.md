# Spec Delta

## MODIFIED Requirements

### Requirement: Round introuvable
Une adresse de round dont l'identifiant n'est pas un UUID ou ne désigne aucun round SHALL répondre 404, pour la page, la correction, la photo et toute écriture.

#### Scenario: Ancienne adresse numérique
- **WHEN** l'utilisateur ouvre `/rounds/12`
- **THEN** le système répond 404

#### Scenario: Round supprimé
- **GIVEN** un round supprimé
- **WHEN** l'utilisateur ouvre son ancienne adresse
- **THEN** le système répond 404

#### Scenario: Écriture sur un identifiant qui n'est pas un UUID
- **GIVEN** une session ouverte
- **WHEN** une demande de correction ou de suppression vise `/rounds/12`
- **THEN** le système répond 404, et aucun round ne change

#### Scenario: Écriture sans session
- **GIVEN** aucune session ouverte
- **WHEN** un client qui demande du JSON envoie `DELETE /rounds/12`
- **THEN** le système répond 401 avec `{ "error": "Session requise" }`

## ADDED Requirements

### Requirement: Refus du serveur détaillé
Quand le serveur refuse une carte incohérente, à la création d'un round, à sa correction ou à l'enregistrement d'un import, le refus SHALL donner les messages des contrôles, dans l'ordre et sous la forme de la barre de l'éditeur : joints par « · », les identiques regroupés avec leur nombre. Il MUST NOT se limiter au nombre de problèmes. Le bouton de l'éditeur garde ce nombre.

#### Scenario: Un seul problème
- **GIVEN** une session ouverte
- **WHEN** une visite de l'application envoie un nouveau round avec un par de 6 au trou 3, tout le reste étant correct
- **THEN** le message éphémère d'erreur dit « Par 6 hors de 3 à 5 », et aucun round n'est écrit

#### Scenario: Demande JSON
- **GIVEN** une session ouverte
- **WHEN** un client qui demande du JSON envoie la même carte
- **THEN** le système répond 422 avec `{ "error": "Par 6 hors de 3 à 5" }`

#### Scenario: Plusieurs problèmes différents
- **WHEN** l'enregistrement d'un import arrive avec pour Gab une somme aller de 36, un OUT de 38, un IN de 34 et un TOT de 70
- **THEN** le refus dit « Somme aller 36 ≠ OUT 38 · OUT + IN 72 ≠ TOT 70 », et ni round ni alias n'est écrit

#### Scenario: Problèmes identiques regroupés
- **WHEN** une carte arrive avec les 18 pars vides et un score de 16 au trou 2 de la ligne 1
- **THEN** le refus dit « Case vide (×18) · Score 16 hors de 1 à 15 »

#### Scenario: Correction refusée
- **GIVEN** un round enregistré
- **WHEN** sa correction arrive avec un par de 6 au trou 3
- **THEN** le refus dit « Par 6 hors de 3 à 5 », et le round ne change pas

#### Scenario: Bouton de l'éditeur
- **WHEN** l'utilisateur saisit 6 comme par du trou 3 dans l'éditeur, tout le reste étant correct
- **THEN** la barre dit « Par 6 hors de 3 à 5 » et le bouton « 1 problème à corriger »

### Requirement: Ordre des joueurs suggérés
Sur la page d'un round, les joueurs que nomme la suggestion de partie virtuelle SHALL être rangés par date de leur round, puis par nom sans tenir compte de la casse, comme sur la page Joueurs.

#### Scenario: Même date, casse différente
- **GIVEN** le round de Manu du 2026-11-19, et un round de Gab et « alex » le 2026-11-18 sur le même parcours et les mêmes tees
- **WHEN** l'utilisateur ouvre le round de Manu
- **THEN** l'encadré dit « alex (18 nov.) et Gab (18 nov.) ont joué ce parcours. »

#### Scenario: Dates différentes
- **GIVEN** le round de Manu du 2026-11-19, un round de Gab le 2026-11-17 et un round de « alex » le 2026-11-18, sur le même parcours et les mêmes tees
- **WHEN** l'utilisateur ouvre le round de Manu
- **THEN** l'encadré nomme Gab avant « alex »

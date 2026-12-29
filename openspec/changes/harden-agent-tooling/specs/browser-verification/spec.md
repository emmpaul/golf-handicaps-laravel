# Spec Delta

## ADDED Requirements

### Requirement: Échec de connexion au navigateur
Quand la connexion au navigateur échoue, chaque commande de pilotage et le diagnostic SHALL dire lequel des deux cas s'applique : aucun navigateur n'écoute, ou un navigateur répond mais refuse le pilotage. Le geste indiqué MUST pouvoir corriger ce cas. La commande sort en code non nul.

#### Scenario: Rien n'écoute
- **WHEN** rien n'écoute sur le port de débogage et qu'on demande les repères de la page
- **THEN** la commande échoue avec « Aucun navigateur n'écoute » et indique `make browser`

#### Scenario: Pilotage refusé
- **GIVEN** un processus répond sur `/json/version`, mais refuse la connexion de pilotage ou n'y répond pas en 5 s
- **WHEN** on demande les repères de la page
- **THEN** la commande échoue en disant que le navigateur refuse le pilotage, donne la cause et indique `make browser-stop`, puis `make browser`

#### Scenario: Diagnostic d'un pilotage refusé
- **GIVEN** le même processus
- **WHEN** on lance le diagnostic
- **THEN** le point « navigateur » est en échec avec le même message, et la commande sort en code non nul

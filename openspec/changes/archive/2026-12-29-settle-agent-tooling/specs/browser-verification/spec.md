# Spec Delta

## MODIFIED Requirements

### Requirement: Mode d'emploi de vérification
Le dépôt SHALL fournir aux agents un mode d'emploi qui couvre le lancement, le diagnostic, le pilotage, les preuves et le nettoyage, avec des commandes exactes. Suivi depuis une base vide, il MUST mener à une application utilisable avec le jeu de démonstration.

#### Scenario: Agent qui découvre l'application
- **WHEN** un agent sans autre contexte suit le mode d'emploi du début à la fin
- **THEN** il ouvre une session par le code partagé, prouve une fonctionnalité de la carte et rend le poste propre

#### Scenario: Instance déjà utilisée
- **WHEN** un autre agent pilote déjà l'application sur ce poste
- **THEN** le mode d'emploi demande de s'arrêter, parce que deux instances ne peuvent pas tourner côte à côte

#### Scenario: Navigateur inconnu qui refuse le pilotage
- **GIVEN** l'agent n'a pas encore lancé de navigateur
- **WHEN** le diagnostic marque « navigateur » en échec parce qu'un navigateur refuse le pilotage
- **THEN** le mode d'emploi demande de s'arrêter et de le dire, sans lancer `make browser-stop`

#### Scenario: Port pris avant le lancement
- **GIVEN** l'agent n'a pas encore lancé de navigateur
- **WHEN** le diagnostic marque « navigateur » en échec parce qu'un autre programme tient le port
- **THEN** le mode d'emploi demande de mettre le même autre `CDP_PORT` devant `make browser` et chaque commande de pilotage, puis de relancer le diagnostic

#### Scenario: Chrome inconnu annoncé au lancement
- **GIVEN** l'agent a mis les données à l'abri et n'a pas encore lancé de navigateur
- **WHEN** `make browser` refuse parce qu'un Chrome de `make browser` tourne déjà
- **THEN** le mode d'emploi demande de rendre les données, puis de s'arrêter et de le dire, sans lancer `make browser-stop` ni `make dev-stop`

#### Scenario: Navigateur encore là après le nettoyage
- **WHEN** l'agent a nettoyé et que le diagnostic marque « navigateur » en échec parce qu'un navigateur refuse le pilotage
- **THEN** le mode d'emploi ne tient pas le nettoyage pour fini : il l'est seulement avec « Aucun navigateur n'écoute »

### Requirement: Échec de connexion au navigateur
Quand la connexion au navigateur échoue, chaque commande de pilotage et le diagnostic SHALL dire lequel des trois cas s'applique : aucun navigateur n'écoute, un autre programme tient le port, ou un navigateur répond mais refuse le pilotage. Le geste indiqué MUST pouvoir corriger ce cas, ou mener à une commande qui nomme l'obstacle restant et le geste qui le corrige. La commande sort en code non nul.

#### Scenario: Rien n'écoute
- **WHEN** rien n'écoute sur le port de débogage et qu'on demande les repères de la page
- **THEN** la commande échoue avec « Aucun navigateur n'écoute » et indique `make browser`

#### Scenario: Port tenu par un autre programme
- **GIVEN** un programme tient le port de débogage et répond en erreur sur `/json/version`, par un 404 par exemple
- **WHEN** on demande les repères de la page
- **THEN** la commande échoue en disant qu'un autre programme tient le port et indique de choisir un autre `CDP_PORT`, sans dire « Aucun navigateur n'écoute »

#### Scenario: Port tenu sans réponse
- **GIVEN** un programme tient le port de débogage, mais coupe la connexion, ne parle pas HTTP ou ne répond pas en 5 s sur `/json/version`
- **WHEN** on demande les repères de la page
- **THEN** la commande échoue avec le même message que pour une réponse en erreur

#### Scenario: Chrome de make browser figé
- **GIVEN** le Chrome de `make browser` tient le port de débogage, mais ne répond plus
- **WHEN** on demande les repères de la page, puis qu'on lance `make browser` avec un autre `CDP_PORT` comme le message l'indique
- **THEN** `make browser` échoue en nommant ce Chrome et indique `make browser-stop`, qui le ferme

#### Scenario: Pilotage refusé
- **GIVEN** un processus répond sur `/json/version`, mais refuse la connexion de pilotage ou n'y répond pas en 5 s
- **WHEN** on demande les repères de la page
- **THEN** la commande échoue en disant que le navigateur refuse le pilotage, donne la cause et indique `make browser-stop`, puis `make browser`

#### Scenario: Diagnostic d'un pilotage refusé
- **GIVEN** le même processus
- **WHEN** on lance le diagnostic
- **THEN** le point « navigateur » est en échec avec le même message, et la commande sort en code non nul

#### Scenario: Diagnostic d'un port pris
- **GIVEN** un programme répond en erreur sur `/json/version`
- **WHEN** on lance le diagnostic
- **THEN** le point « navigateur » est en échec en disant qu'un autre programme tient le port, et la commande sort en code non nul

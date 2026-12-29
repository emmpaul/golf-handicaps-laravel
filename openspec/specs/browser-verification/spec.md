# browser-verification Specification

## Purpose
Donner à un agent qui ne connaît pas l'application un moyen scripté de la lancer, de la piloter comme un joueur et de garder la preuve de ce qu'il a vu, sans versionner de test navigateur.

## Requirements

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

### Requirement: Diagnostic en lecture seule
Une commande de diagnostic SHALL dire si l'instance mérite d'être pilotée : application qui répond, version servie égale à `version.txt`, assets compilés, code d'accès réglé, navigateur joignable. Elle MUST nommer chaque point en échec, sortir en code non nul s'il y en a un, et ne rien modifier.

#### Scenario: Tout est prêt
- **WHEN** l'application et le navigateur répondent
- **THEN** chaque point est marqué réussi et la commande sort en code 0

#### Scenario: Navigateur arrêté
- **WHEN** aucun navigateur n'écoute sur le port de débogage
- **THEN** la commande sort en code non nul, nomme le navigateur et indique `make browser`

### Requirement: Pilotage par les repères visibles
Les commandes de pilotage SHALL désigner un élément par son rôle et son nom accessibles, ou par son libellé, et passer par le vrai parcours de l'utilisateur. Un repère introuvable ou ambigu MUST faire échouer la commande.

#### Scenario: Toucher un lien
- **WHEN** on demande de toucher le lien nommé « Rounds » de la barre d'onglets
- **THEN** la page des rounds s'ouvre, et la commande affiche son adresse et ses repères accessibles

#### Scenario: Repère introuvable
- **WHEN** aucun bouton ne porte le nom demandé
- **THEN** la commande sort en code non nul en citant ce nom, sans rien toucher d'autre

### Requirement: Code d'accès jamais affiché
L'ouverture de session SHALL lire le code d'accès dans la configuration locale. Le code MUST NOT apparaître dans la sortie, une capture, un journal ou les arguments d'une commande.

#### Scenario: Ouverture de session
- **WHEN** l'agent lance la commande qui ouvre la session
- **THEN** l'accueil s'affiche, et la sortie ne contient pas la valeur de `APP_PASSCODE`

### Requirement: Preuves conservées
Une preuve SHALL montrer l'action et l'état qui en résulte, et joindre les erreurs de console de chaque étape. Les captures et relevés vont sous `reports/captures/<changement>/` et MUST survivre au nettoyage.

#### Scenario: Erreur de console
- **WHEN** une page lève une erreur JavaScript pendant une étape
- **THEN** la commande affiche cette erreur avec l'adresse de la page

#### Scenario: Après le nettoyage
- **WHEN** l'agent a nettoyé le poste
- **THEN** les captures existent encore et le navigateur lancé pour la vérification est arrêté

### Requirement: Nettoyage limité à ce qui a été lancé
Le nettoyage SHALL arrêter seulement ce que la vérification a lancé, et rendre les données locales mises à l'abri. Il MUST NOT arrêter le navigateur personnel de l'utilisateur.

#### Scenario: Navigateur personnel ouvert
- **GIVEN** l'utilisateur a son propre Chrome ouvert
- **WHEN** l'agent nettoie
- **THEN** ce Chrome reste ouvert et celui de la vérification est arrêté

### Requirement: Carte des fonctionnalités
Le dépôt SHALL tenir une carte des fonctionnalités, un fichier chacune, qui dit du point de vue de l'utilisateur ce qu'elle est, comment l'atteindre, comment la piloter et quel état la prouve. Chaque page de l'application MUST figurer dans la carte ; un test échoue sinon.

#### Scenario: Page ajoutée sans la carte
- **WHEN** un changement ajoute la page `/rounds/compare` sans la mettre dans la carte
- **THEN** `make test-backend` échoue en nommant `/rounds/compare`

#### Scenario: Donnée absente du jeu de démonstration
- **WHEN** un parcours demande une donnée que le jeu de démonstration n'a pas
- **THEN** la carte le note comme un échec connu avec sa raison, sans alléger le parcours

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

### Requirement: Vérification avec le serveur de développement
Le mode d'emploi SHALL donner l'ordre à suivre pour prouver un scénario qui demande `make dev` : le lancement complet et son diagnostic en code 0 d'abord, `make dev` ensuite. Il MUST dire que l'échec du point « assets compilés » est alors attendu, que `make dev` tourne jusqu'au nettoyage, et comment vérifier à la fin du parcours que Vite répond encore.

#### Scenario: Scénario à prouver pendant le développement
- **GIVEN** un scénario demande que `make dev` tourne et que `public/hot` existe
- **WHEN** un agent sans autre contexte suit le mode d'emploi
- **THEN** le diagnostic sort en code 0 avant le lancement de `make dev`, et le parcours se fait pendant que `public/hot` existe et que le navigateur répond

#### Scenario: Diagnostic relancé pendant le développement
- **GIVEN** l'agent a lancé `make dev` après un diagnostic en code 0
- **WHEN** il relance le diagnostic, qui sort en code non nul avec « assets compilés » pour seul échec
- **THEN** le mode d'emploi lui dit de poursuivre le parcours sans lancer `make dev-stop`

#### Scenario: Autre point en échec pendant le développement
- **GIVEN** `make dev` tourne
- **WHEN** le diagnostic marque aussi « navigateur » en échec
- **THEN** le mode d'emploi demande de corriger ce point avant de poursuivre

#### Scenario: Serveur de développement arrêté pendant le parcours
- **GIVEN** `make dev` a été lancé après un diagnostic en code 0
- **WHEN** Vite ne répond plus ou `public/hot` n'existe plus avant la fin du parcours
- **THEN** le mode d'emploi demande de relancer `make dev`, puis de refaire le parcours

#### Scenario: Nettoyage après le développement
- **WHEN** l'agent suit le nettoyage du mode d'emploi, une fois le parcours fini
- **THEN** le Vite et le navigateur qu'il a lancés sont arrêtés, et `public/hot` n'existe plus

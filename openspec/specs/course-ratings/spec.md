# course-ratings Specification

## Purpose
Donner à chaque parcours connu (nom et tees) une course rating et un slope, pour que les différentiels et le handicap de jeu tiennent compte de la difficulté du parcours. Ce changement couvre la saisie à la main ; la recherche sur Simulator Golf Tour s'y ajoutera.

## Requirements

### Requirement: Rating et slope d'un parcours
Le système SHALL associer à chaque parcours connu, identifié par son nom et ses tees sans tenir compte de la casse ni des espaces autour, au plus une course rating, à une décimale entre 40,0 et 90,0, et un slope, entier entre 55 et 155. Seules des valeurs confirmées, saisies à la main ou proposées puis confirmées par un utilisateur, MUST entrer dans les calculs. Une rating confirmée s'applique à tous les rounds joués sur ce parcours et ces tees, passés et futurs.

#### Scenario: Même parcours, autre casse
- **GIVEN** « BETHPAGE BLACK / Red » avec une rating de 71,4 et un slope de 144
- **WHEN** un round est enregistré sur « Bethpage Black / red »
- **THEN** les différentiels de ce round utilisent 71,4 et 144

#### Scenario: Autres tees
- **GIVEN** « BETHPAGE BLACK / Red » avec une rating de 71,4 et un slope de 144
- **WHEN** un round est enregistré sur « BETHPAGE BLACK / Blue »
- **THEN** ce round est sans rating

#### Scenario: Proposition non confirmée
- **GIVEN** la carte `IMG_3064` enregistrée et la proposition 71,4 / 144 du tee Red pour « BETHPAGE BLACK / Red », non confirmée
- **WHEN** l'utilisateur ouvre la page de ce round
- **THEN** le round est « sans rating », et les différentiels de Gab et de Manu valent 1,0 et 17,0

### Requirement: Saisie et correction à la main
Sur la page Parcours, le système SHALL permettre de saisir ou de corriger la rating et le slope de chaque parcours. La rating accepte une virgule ou un point et une décimale au plus ; le slope est un entier. Une valeur hors bornes, vide ou mal formée MUST être refusée sans rien enregistrer, avec « Rating entre 40,0 et 90,0 » ou « Slope entre 55 et 155 ». Une saisie acceptée entre aussitôt dans les calculs.

#### Scenario: Saisie acceptée
- **WHEN** l'utilisateur saisit « 71,4 » et « 144 » pour « BETHPAGE BLACK / Red »
- **THEN** la ligne du parcours affiche le slope 144 et « Rating 71,4 », et un message « Rating enregistrée. » s'affiche

#### Scenario: Point décimal
- **WHEN** l'utilisateur saisit « 90.0 » et « 155 »
- **THEN** la rating 90,0 et le slope 155 sont enregistrés

#### Scenario: Bornes basses incluses
- **WHEN** l'utilisateur saisit « 40,0 » et « 55 »
- **THEN** la rating 40,0 et le slope 55 sont enregistrés

#### Scenario: Slope hors bornes
- **WHEN** l'utilisateur saisit « 71,4 » et « 160 »
- **THEN** la saisie est refusée avec « Slope entre 55 et 155 » sous le champ du slope, et rien n'est enregistré

#### Scenario: Slope non entier
- **WHEN** l'utilisateur saisit « 71,4 » et « 144,5 »
- **THEN** la saisie est refusée avec « Slope entre 55 et 155 »

#### Scenario: Rating refusée
- **WHEN** l'utilisateur saisit pour la rating « 39,9 », « 90,1 », « 71,45 », « abc » ou rien, avec un slope de 144
- **THEN** la saisie est refusée avec « Rating entre 40,0 et 90,0 » sous le champ de la rating, et rien n'est enregistré

#### Scenario: Correction
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144 et la carte `IMG_3064` enregistrée
- **WHEN** l'utilisateur corrige à « 70,0 » et « 130 »
- **THEN** la ligne affiche le slope 130 et « Rating 70,0 », le différentiel de Gab vaut 1,7 et celui de Manu 15,6

#### Scenario: Parcours sans round
- **WHEN** une saisie vise un parcours et des tees sur lesquels aucun round n'est enregistré
- **THEN** elle est refusée avec « Parcours introuvable » et rien n'est enregistré

### Requirement: Retrait d'une rating
Sur la page Parcours, le système SHALL proposer « Retirer la rating » dans la ligne ouverte de chaque parcours qui a une rating, et sur lui seul. Le retrait efface la rating et le slope du parcours et de ses tees, sans tenir compte de la casse ni des espaces autour : le parcours redevient « sans rating », ses rounds se calculent de nouveau sur le par total du round et le slope 113, et le message « Rating retirée. » s'affiche.

#### Scenario: Rating retirée
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144 et la carte `IMG_3064` enregistrée
- **WHEN** l'utilisateur touche « Retirer la rating » sur la ligne de « BETHPAGE BLACK / Red »
- **THEN** la ligne passe dans « À régler », refermée, avec « Sans rating » ; rouverte, ses champs « Rating » et « Slope » sont vides ; le message « Rating retirée. » s'affiche, et les différentiels de Gab et de Manu valent 1,0 et 17,0

#### Scenario: Retrait sans tenir compte de la casse
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** une demande de retrait vise « bethpage black / RED »
- **THEN** « BETHPAGE BLACK / Red » redevient « sans rating »

#### Scenario: Parcours sans rating
- **GIVEN** « PAYNES VALLEY / Blue » sans rating
- **WHEN** l'utilisateur ouvre `/courses` et touche « PAYNES VALLEY · Blue »
- **THEN** la ligne de « PAYNES VALLEY / Blue » ne propose pas « Retirer la rating »

### Requirement: Retrait refusé
Une demande de retrait qui vise un parcours sans round MUST être refusée avec « Parcours introuvable », et une demande qui vise un parcours sans rating avec « Parcours déjà sans rating », sans rien changer.

#### Scenario: Retrait d'une rating déjà retirée
- **GIVEN** « PAYNES VALLEY / Blue » sans rating, avec un round enregistré
- **WHEN** une demande de retrait vise « PAYNES VALLEY / Blue »
- **THEN** elle est refusée avec « Parcours déjà sans rating » et rien ne change

#### Scenario: Retrait d'un parcours sans round
- **WHEN** une demande de retrait vise un parcours et des tees sur lesquels aucun round n'est enregistré
- **THEN** elle est refusée avec « Parcours introuvable » et rien ne change

### Requirement: Page Parcours
Le système SHALL afficher une page Parcours qui liste chaque parcours connu, nom et tees, sur une ligne repliable. Sans round, la page affiche « Aucun parcours : enregistrez d'abord un round. ». La page MUST être une section de la barre de navigation, l'onglet « Parcours », et rester atteignable depuis la page d'un round par sa rating.

#### Scenario: Aucun parcours
- **GIVEN** une base sans round
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page affiche « Aucun parcours : enregistrez d'abord un round. », sans slope moyen, recherche, tri ni pagination

#### Scenario: Navigation
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la barre garde ses quatre onglets et le bouton Importer, et marque « Parcours » comme section courante

#### Scenario: Ouverture par l'onglet
- **WHEN** l'utilisateur touche l'onglet « Parcours » depuis la page Rounds
- **THEN** la page Parcours s'ouvre

#### Scenario: Plus de lien depuis la liste des rounds
- **WHEN** l'utilisateur ouvre `/rounds`
- **THEN** la page n'affiche plus de lien « Parcours » à côté de son titre ; « Saisie manuelle » reste

#### Scenario: Depuis la page d'un round
- **WHEN** l'utilisateur touche la rating (« 71,4 / 144 » ou « SANS RATING ») sur la page d'un round
- **THEN** la page Parcours s'ouvre

#### Scenario: Sans session
- **GIVEN** un navigateur sans session
- **WHEN** il ouvre `/courses`, envoie une saisie de rating ou une demande de retrait
- **THEN** la lecture est redirigée vers `/login`, et la saisie comme le retrait ne changent rien

### Requirement: Bloc d'un parcours
Chaque ligne de la page Parcours SHALL montrer le nom suivi de « · » et des tees, puis « Rating 71,4 » ou « Sans rating », le par du round le plus récent joué dessus (« Par 71 ») et le nombre de rounds joués sur ce parcours et ces tees (« 3 rounds », « 1 round »). Un parcours qui a une rating montre en plus son slope et sa barre. Un parcours confirmé MUST NOT répéter « Confirmé » : son groupe le dit.

#### Scenario: Parcours sans rating
- **GIVEN** la carte `IMG_3064` enregistrée, sans rating, et 3 rounds sur ce parcours
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne montre « BETHPAGE BLACK » suivi de « · Red » et « Sans rating · Par 71 · 3 rounds », sans slope ni barre

#### Scenario: Parcours avec rating
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144, joué 1 fois
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne montre « BETHPAGE BLACK · Red », le slope 144, sa barre et « Rating 71,4 · Par 71 · 1 round », sans pastille

#### Scenario: Rating gardée pendant une nouvelle proposition
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144, dont la recherche relancée est en « Proposition à confirmer »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne est dans « À régler » avec le slope 144, sa barre, « Rating 71,4 » et la pastille « Proposition à confirmer »

### Requirement: Champs nommés par parcours
Sur la page Parcours, chaque champ de saisie et chaque bouton « Retirer la rating » SHALL porter un nom accessible qui nomme son parcours et ses tees, et la page MUST NOT défiler horizontalement à 320 px.

#### Scenario: Noms accessibles
- **WHEN** l'utilisateur ouvre `/courses`, touche « BETHPAGE BLACK · Red », puis « PAYNES VALLEY · Blue »
- **THEN** les champs s'appellent « Rating de BETHPAGE BLACK / Red » et « Slope de BETHPAGE BLACK / Red », puis « Rating de PAYNES VALLEY / Blue » et « Slope de PAYNES VALLEY / Blue »

#### Scenario: Bouton de retrait nommé
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses` et touche « BETHPAGE BLACK · Red »
- **THEN** le bouton « Retirer la rating » de cette ligne s'appelle « Retirer la rating de BETHPAGE BLACK / Red »

#### Scenario: Téléphone
- **WHEN** l'utilisateur ouvre `/courses` sur un écran de 320 px
- **THEN** chaque ligne empile le parcours, sa barre et sa méta, la saisie d'une ligne ouverte tient dans l'écran, et la page ne défile pas horizontalement

### Requirement: Recherche lancée pour un parcours nouveau
À l'enregistrement ou à la correction d'un round dont le parcours et les tees n'ont encore aucune ligne de rating, sans tenir compte de la casse ni des espaces autour, le système SHALL lancer en arrière-plan la recherche de leur rating sur Simulator Golf Tour, sans retarder l'enregistrement. Une paire qui a déjà une ligne, recherchée, en cours de recherche ou saisie à la main, MUST NOT être recherchée de nouveau sans action de l'utilisateur.

#### Scenario: Premier round sur un parcours
- **WHEN** l'utilisateur enregistre le premier round sur « CALANOVA GOLF CLUB / Yellow »
- **THEN** le round est enregistré, et la page Parcours montre ce parcours en « Recherche en cours »

#### Scenario: Même parcours, autre casse
- **GIVEN** « BETHPAGE BLACK / Red » déjà recherché
- **WHEN** l'utilisateur enregistre un round sur « Bethpage Black / red »
- **THEN** aucune nouvelle recherche n'est lancée

#### Scenario: Parcours renommé par une correction
- **GIVEN** un round sur « PAYNES VALLEY / Blue », déjà recherché
- **WHEN** l'utilisateur corrige ce round en « THE SANCTUARY / White », sans ligne de rating
- **THEN** une recherche est lancée pour « THE SANCTUARY / White »

#### Scenario: Rating saisie avant la recherche
- **GIVEN** « BETHPAGE BLACK / Red » saisi à la main à 71,4 / 144
- **WHEN** un nouveau round est enregistré sur « BETHPAGE BLACK / Red »
- **THEN** aucune recherche n'est lancée et la rating reste 71,4 / 144

### Requirement: Recherche des parcours déjà enregistrés
Le système SHALL offrir une commande d'administration qui lance la recherche de chaque parcours connu qui n'a pas encore de ligne de rating, une seule fois par paire, et affiche le nombre de recherches lancées. Lancée deux fois de suite, la seconde fois MUST n'en lancer aucune. Le service `migrate` la lance à chaque déploiement (spec `deployment`).

#### Scenario: Première mise à jour
- **GIVEN** une base avec 6 paires parcours et tees, dont « PAYNES VALLEY / Blue » et « PAYNES VALLEY / Blue 6212yd », et aucune ligne de rating
- **WHEN** l'opérateur lance la commande
- **THEN** elle affiche « 6 recherches de rating mises en file. » et la page Parcours montre les 6 parcours en « Recherche en cours »

#### Scenario: Seconde exécution
- **WHEN** l'opérateur relance la commande juste après
- **THEN** elle affiche « 0 recherche de rating mise en file. » et s'arrête avec le code 0

#### Scenario: Ratings déjà saisies
- **GIVEN** « BETHPAGE BLACK / Red » saisi à la main et « PAYNES VALLEY / Blue » sans ligne
- **WHEN** l'opérateur lance la commande
- **THEN** elle affiche « 1 recherche de rating mise en file. » et « BETHPAGE BLACK / Red » garde 71,4 / 144

### Requirement: Correspondance sur la liste Simulator Golf Tour
La recherche SHALL chercher dans la liste des parcours de Simulator Golf Tour un parcours de même nom, sans tenir compte de la casse, des accents, de la ponctuation, de « & » écrit « and » ni d'un « The » en tête, et de même par total que le round le plus récent de la paire. Un seul nom égal au même par MUST être retenu sans demande. Plusieurs noms égaux, ou à défaut les noms qui contiennent l'autre au même par, dix au plus, MUST être proposés au choix ; aucun donne « Introuvable sur SGT ».

#### Scenario: Nom en capitales avec « The »
- **WHEN** la recherche porte sur « THE SANCTUARY / White », par 72
- **THEN** le parcours SGT « Sanctuary » (Sedalia, CO, par 72) est retenu sans demande à l'utilisateur

#### Scenario: Par différent
- **WHEN** la recherche porte sur « PAYNES VALLEY / Blue », par 72, et que SGT liste « Paynes Valley » (par 72) et « Paynes Valley 19th » (par 3)
- **THEN** « Paynes Valley » est retenu, sans demande

#### Scenario: Noms qui se contiennent
- **WHEN** la recherche porte sur « SANCTUARY COVE / Blue », par 72, sans nom égal sur SGT
- **THEN** le parcours est « Parcours SGT à choisir » avec les candidats « Sanctuary » (par 72) et « The Pines Sanctuary Cove » (par 72), sans « Sanctuary GC » ni « Sanctuary Lake » (par 71)

#### Scenario: Un seul candidat en sous-chaîne
- **WHEN** un seul parcours SGT au même par contient le nom du round, sans nom égal
- **THEN** le parcours est « Parcours SGT à choisir » avec ce seul candidat, sans être retenu d'office

#### Scenario: Aucune correspondance
- **WHEN** aucun parcours SGT de même par n'a un nom égal ou qui se contient
- **THEN** le parcours est « Introuvable sur SGT »

#### Scenario: Aucun round sur la paire
- **WHEN** la recherche d'une paire démarre alors que son dernier round a été supprimé ou renommé
- **THEN** le parcours est « Saisie manuelle » avec la note « Aucun round sur ce parcours », sans requête vers SGT

### Requirement: Liste Simulator Golf Tour gardée 24 heures
Le système SHALL garder la liste des parcours de Simulator Golf Tour 24 heures après l'avoir téléchargée, et la réutiliser pour toutes les recherches de cette période. Une liste illisible MUST NOT être gardée.

#### Scenario: Plusieurs recherches dans la journée
- **WHEN** 6 recherches s'exécutent en moins de 24 heures
- **THEN** la liste SGT n'est téléchargée qu'une fois

#### Scenario: Liste périmée
- **GIVEN** une liste téléchargée il y a 25 heures
- **WHEN** une recherche s'exécute
- **THEN** la liste est téléchargée de nouveau

### Requirement: Proposition lue sur la carte SGT
Le parcours SGT retenu, le système SHALL lire sur son image de carte, par l'IA, le par et la rating et le slope de chaque tee, et proposer ceux du tee qui porte le nom des tees du round, sans tenir compte de la casse, des espaces ni d'une distance en fin de tees. Sans tee de ce nom, il MUST lister les tees lus et demander lequel retenir. Une rating hors de 40,0 à 90,0 ou un slope hors de 55 à 155 MUST rendre la lecture inexploitable.

#### Scenario: Proposition pour Bethpage Black
- **WHEN** la recherche aboutit pour « BETHPAGE BLACK / Red » et que l'IA lit Blue 77,5 / 155, White 74,2 / 148, Red 71,4 / 144, Junior 71,0 / 120 et PAR3 54,0 / 120, par 71
- **THEN** le parcours est « Proposition à confirmer » avec la proposition « tee Red, 71,4 / 144 », et l'index des joueurs ne change pas

#### Scenario: Distance dans les tees
- **WHEN** les tees du round sont « White 6023yd » et la carte SGT a un tee « White » à 74,2 / 148
- **THEN** la proposition est « tee White, 74,2 / 148 »

#### Scenario: Tee absent de la carte
- **WHEN** les tees du round sont « Gold » et la carte SGT a les tees Blue, White, Red, Junior et PAR3
- **THEN** le parcours est « Tee à choisir » et la page liste les cinq tees lus avec leur rating et leur slope

#### Scenario: Par de la carte différent
- **WHEN** l'IA lit un par 72 sur la carte d'un parcours dont le round a un par 71
- **THEN** le parcours est « Saisie manuelle » avec la note « Par de la carte SGT différent »

#### Scenario: Image qui n'est pas une carte
- **WHEN** l'IA répond que l'image n'est pas une carte de score, ou lit un slope de 160
- **THEN** le parcours est « Saisie manuelle » avec la note « Lecture IA impossible »

### Requirement: Lecture de la carte sous le budget IA
La lecture d'une carte SGT SHALL utiliser la clé d'API, le modèle, le plafond mensuel et le cumul du mois de la lecture des photos (spec `scorecard-ai-completion`). Avant l'appel, si le cumul plus le coût maximal d'une lecture de carte dépasse le plafond, aucun appel MUST NOT être fait. Chaque appel facturé MUST être compté, même si sa réponse est inexploitable.

#### Scenario: Sans clé d'API
- **GIVEN** aucune clé d'API n'est configurée
- **WHEN** la recherche de « BETHPAGE BLACK / Red » retient le parcours SGT 30
- **THEN** aucun appel n'est fait, et le parcours est « Saisie manuelle » avec la note « Lecture IA désactivée » et le lien « Carte SGT »

#### Scenario: Budget atteint
- **GIVEN** un plafond de 5 $, un coût maximal de lecture de carte de 19 000 micro-dollars et un cumul du mois de 4 990 000 micro-dollars
- **WHEN** la recherche de « BETHPAGE BLACK / Red » retient le parcours SGT 30
- **THEN** aucun appel n'est fait, et le parcours est « Saisie manuelle » avec la note « Budget IA du mois atteint »

#### Scenario: Appel compté
- **GIVEN** le modèle coûte 2 micro-dollars par token d'entrée et 10 par token de sortie
- **WHEN** une lecture de carte facture 1 500 tokens d'entrée et 300 tokens de sortie
- **THEN** le cumul du mois augmente d'exactement 6 000 micro-dollars

#### Scenario: Réponse inexploitable facturée
- **WHEN** l'IA répond par un slope de 160, facturé 1 500 tokens d'entrée et 300 de sortie au même modèle
- **THEN** le cumul du mois augmente de 6 000 micro-dollars et le parcours est « Saisie manuelle » avec la note « Lecture IA impossible »

### Requirement: Données envoyées pour une recherche
Une recherche SHALL n'envoyer à Simulator Golf Tour que la demande de sa liste de parcours et celle de l'image de carte du parcours retenu, par son identifiant, et à Anthropic que cette image, telle que servie par SGT, avec une consigne fixe. Elle MUST NOT envoyer ni le nom de parcours saisi, ni le nom d'un joueur, ni un score, ni un index.

#### Scenario: Requêtes vers SGT
- **WHEN** la recherche de « BETHPAGE BLACK / Red » aboutit
- **THEN** les seules requêtes vers SGT sont `GET https://simulatorgolftour.com/courses` (si la liste n'est pas gardée) et `GET` de l'image de carte du parcours 30, aucune ne contient « BETHPAGE BLACK »

#### Scenario: Requête vers Anthropic
- **GIVEN** les joueurs Gab, Manu et Sean et la carte `IMG_3064` enregistrée
- **WHEN** la carte SGT de Bethpage Black est lue
- **THEN** la requête contient une seule image, celle de SGT, et ne contient ni « Gab », ni « Manu », ni « Sean », ni « BETHPAGE BLACK »

### Requirement: Simulator Golf Tour injoignable
Quand la liste ou l'image de carte de Simulator Golf Tour ne répond pas, répond par une erreur ou dans un format inattendu, le système SHALL réessayer la recherche une fois. Quand la seconde tentative échoue ainsi, il SHALL mettre le parcours en « Recherche échouée » avec la note « SGT injoignable ». À l'adresse d'une carte, une réponse autre qu'une image JPEG est un format inattendu : elle MUST NOT être envoyée à l'IA. La saisie à la main et « Relancer la recherche » MUST rester possibles.

#### Scenario: Deux échecs
- **WHEN** la liste SGT répond par une erreur HTTP 503 aux deux tentatives
- **THEN** le parcours est « Recherche échouée », la note « SGT injoignable » et l'action « Relancer la recherche » s'affichent

#### Scenario: Échec passager
- **WHEN** la liste SGT ne répond pas à la première tentative puis répond normalement à la seconde
- **THEN** la recherche aboutit comme si aucune erreur n'avait eu lieu

#### Scenario: Page sans liste
- **WHEN** la page SGT ne contient plus le bloc de la liste des parcours
- **THEN** le parcours finit en « Recherche échouée » avec la note « SGT injoignable », et aucune liste n'est gardée

#### Scenario: Image SGT illisible
- **GIVEN** le parcours de « BETHPAGE BLACK / Red » est trouvé sur la liste SGT
- **WHEN** l'adresse de sa carte SGT répond 200 avec une page HTML aux deux tentatives
- **THEN** le parcours finit en « Recherche échouée » avec la note « SGT injoignable », et l'IA n'est pas appelée

### Requirement: Recherche désactivée
Le système SHALL lire `SGT_LOOKUP`, `on` par défaut. À `off`, une recherche MUST NOT faire aucune requête vers Simulator Golf Tour ni aucun appel à l'IA, et finit en « Saisie manuelle » avec la note « Recherche SGT désactivée ». Une valeur autre que `on` ou `off` MUST faire échouer le démarrage du web, du worker et des migrations avec un message qui nomme `SGT_LOOKUP`.

#### Scenario: Recherche à off
- **GIVEN** `SGT_LOOKUP=off`
- **WHEN** un round est enregistré sur un parcours nouveau
- **THEN** aucune requête n'est faite vers SGT et le parcours est « Saisie manuelle » avec la note « Recherche SGT désactivée »

#### Scenario: Variable absente
- **WHEN** le worker démarre sans `SGT_LOOKUP`
- **THEN** les recherches interrogent SGT

#### Scenario: Valeur inconnue
- **WHEN** le web ou le worker démarre avec `SGT_LOOKUP=yes`
- **THEN** le démarrage échoue avec un message qui nomme `SGT_LOOKUP`

### Requirement: Statuts de la recherche
Sur la page Parcours, chaque parcours de « À régler » qui a une ligne de rating SHALL afficher, sans l'ouvrir, l'état de sa recherche par l'un de ces libellés exacts : « Recherche en cours », « Proposition à confirmer », « Parcours SGT à choisir », « Tee à choisir », « Saisie manuelle », « Introuvable sur SGT » ou « Recherche échouée », suivi de sa note quand il en a une. L'état « Confirmé » se lit au groupe « Confirmés ».

#### Scenario: Recherche échouée
- **GIVEN** « PAYNES VALLEY / Blue » en échec avec la note « SGT injoignable »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne montre « Sans rating », « Recherche échouée » et « SGT injoignable »

#### Scenario: Rating confirmée
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne est dans « Confirmés » avec le slope 144 et « Rating 71,4 », sans statut ni note

### Requirement: Parcours SGT et proposition sur la page Parcours
Sur la page Parcours, la ligne ouverte d'un parcours dont un parcours SGT est retenu SHALL montrer son nom et son lieu SGT et les liens « Carte SGT » (image de carte) et « The Course View », ouverts dans un nouvel onglet. Il SHALL montrer selon son état la proposition avec « Confirmer », les tees lus chacun avec « Retenir », ou les candidats SGT chacun avec son lieu, son par, son lien « Carte SGT » et « Choisir ».

#### Scenario: Proposition à confirmer
- **GIVEN** la recherche de « BETHPAGE BLACK / Red » aboutie sur le parcours SGT 30
- **WHEN** l'utilisateur ouvre `/courses` et touche « BETHPAGE BLACK · Red »
- **THEN** la ligne montre « Sans rating », « SGT : Bethpage Black » et « Farmingdale, NY », « 71,4 / 144 » avec « Tee Red, lu sur la carte SGT », l'action « Confirmer », un lien « Carte SGT » vers `https://simulatorgolftour.com/public/assets/courseImages/scorecards/scorecard_30.jpg` et un lien « The Course View » vers `https://thecourseview.com/courses/bethpage-black`

#### Scenario: Lien The Course View d'un nom avec ponctuation
- **GIVEN** le parcours SGT retenu « Diamond Hawk Golf Course & Pub »
- **WHEN** l'utilisateur ouvre `/courses` et touche ce parcours
- **THEN** le lien « The Course View » mène à `https://thecourseview.com/courses/diamond-hawk-golf-course-pub`

#### Scenario: Candidats
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre « Sanctuary » (Sedalia, CO, par 72) et « The Pines Sanctuary Cove » (Hope Island, Queensland, Australia, par 72)
- **WHEN** l'utilisateur ouvre `/courses` et touche « SANCTUARY COVE · Blue »
- **THEN** la ligne liste les deux candidats avec leur lieu, « Par 72 », un lien « Carte SGT » et l'action « Choisir »

#### Scenario: Sans parcours SGT retenu
- **GIVEN** « CALA NOVA / White » « Introuvable sur SGT »
- **WHEN** l'utilisateur ouvre `/courses` et touche « CALA NOVA · White »
- **THEN** la ligne ne montre ni lien « Carte SGT », ni lien « The Course View »

### Requirement: Page Parcours rafraîchie pendant une recherche
Tant qu'au moins un parcours est « Recherche en cours », la page Parcours SHALL relire l'état des parcours toutes les 2 secondes, sans recharger la page, ni perdre une saisie en cours, ni changer la ligne ouverte, la recherche, le tri ou la page affichée, et MUST cesser de le faire dès qu'aucun parcours n'est en recherche.

#### Scenario: Recherche qui aboutit
- **GIVEN** la page Parcours ouverte avec « BETHPAGE BLACK / Red » en « Recherche en cours »
- **WHEN** la recherche aboutit
- **THEN** la ligne passe à « Proposition à confirmer » dans les 2 secondes, sans action de l'utilisateur

#### Scenario: Aucune recherche en cours
- **GIVEN** aucun parcours en « Recherche en cours »
- **WHEN** l'utilisateur laisse la page Parcours ouverte une minute
- **THEN** la page ne relit pas l'état des parcours

#### Scenario: Recherche qui aboutit sur une ligne ouverte
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK / Red », en « Recherche en cours », avec « 71 » tapé dans « Rating »
- **WHEN** la recherche aboutit sur une proposition
- **THEN** la ligne reste ouverte, la proposition s'affiche et « Rating » contient toujours « 71 »

### Requirement: Confirmation d'une proposition
Sur la page Parcours, « Confirmer » SHALL enregistrer la rating et le slope proposés comme valeurs confirmées du parcours et de ses tees, passer le parcours à « Confirmé », recalculer l'historique de tous les joueurs qui ont un round sur ce parcours, et afficher « Rating confirmée. ».

#### Scenario: Confirmation
- **GIVEN** la carte `IMG_3064` enregistrée et la proposition 71,4 / 144 du tee Red pour « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur touche « Confirmer »
- **THEN** la ligne passe dans « Confirmés », refermée, avec le slope 144 et « Rating 71,4 », le message « Rating confirmée. » s'affiche, et les différentiels de Gab et de Manu sur cette carte passent de 1,0 à 0,5 et de 17,0 à 13,0

### Requirement: Choix d'un tee lu
Sur la page Parcours, « Retenir » sur un tee lu SHALL enregistrer sa rating et son slope comme valeurs confirmées du parcours, passer le parcours à « Confirmé », recalculer l'historique des joueurs du parcours, et afficher « Rating confirmée. ».

#### Scenario: Tee retenu
- **GIVEN** « BETHPAGE BLACK / Gold » en « Tee à choisir » avec les tees lus de la carte SGT 30
- **WHEN** l'utilisateur touche « Retenir » sur le tee White
- **THEN** la ligne passe dans « Confirmés », refermée, avec le slope 148 et « Rating 74,2 », et les rounds de « BETHPAGE BLACK / Gold » se calculent sur 74,2 et 148

### Requirement: Choix d'un parcours SGT candidat
Sur la page Parcours, « Choisir » sur un candidat SGT SHALL retenir ce parcours SGT, avec son nom et son lieu, remettre le parcours en « Recherche en cours » et relancer la recherche à partir de la lecture de sa carte, sans refaire la correspondance des noms, et afficher « Recherche relancée. ».

#### Scenario: Candidat choisi
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre « Sanctuary » et « The Pines Sanctuary Cove »
- **WHEN** l'utilisateur touche « Choisir » sur « The Pines Sanctuary Cove »
- **THEN** la ligne passe à « Recherche en cours » avec « SGT : The Pines Sanctuary Cove », puis sa carte est lue et sa proposition ou ses tees s'affichent

### Requirement: Relance de la recherche
Sur la page Parcours, la ligne ouverte de chaque parcours qui a une ligne de rating SHALL proposer « Relancer la recherche ». La relance oublie le parcours SGT retenu, remet le parcours en « Recherche en cours », relance toute la recherche et affiche « Recherche relancée. ». Elle MUST NOT changer une rating confirmée avant une nouvelle confirmation. Deux relances rapprochées MUST donner une seule recherche exécutée.

#### Scenario: Recherche relancée sur un parcours confirmé
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144
- **WHEN** l'utilisateur relance la recherche et qu'elle aboutit sur une proposition
- **THEN** la ligne est dans « À régler » avec le slope 144, « Rating 71,4 » et « Proposition à confirmer », et les différentiels restent calculés sur 71,4 et 144 jusqu'à une nouvelle confirmation

#### Scenario: Relance après un échec
- **GIVEN** « PAYNES VALLEY / Blue » en « Recherche échouée », « SGT injoignable »
- **WHEN** l'utilisateur relance la recherche et que SGT répond
- **THEN** la note disparaît et le parcours passe à l'issue de la nouvelle recherche

#### Scenario: Double relance
- **WHEN** l'utilisateur relance deux fois la recherche de « PAYNES VALLEY / Blue » avant que la première ait fini
- **THEN** une seule lecture de la carte est faite et comptée dans le budget

### Requirement: Saisie à la main d'un parcours recherché
Une rating saisie à la main SHALL passer le parcours à « Confirmé », quel que soit l'état de sa recherche, et garder ce qui a été lu sur SGT. Une saisie pour une paire qui n'a pas encore de ligne MUST créer la ligne « Confirmé » sans lancer de recherche.

#### Scenario: Saisie pendant une proposition
- **GIVEN** la proposition 71,4 / 144 du tee Red pour « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur saisit « 71,0 » et « 140 »
- **THEN** la ligne passe dans « Confirmés », refermée, avec le slope 140 et « Rating 71,0 », et les rounds du parcours se calculent sur 71,0 et 140

### Requirement: Recherche gardée après un retrait
Le retrait d'une rating confirmée SHALL redonner au parcours l'état de sa dernière recherche : « Proposition à confirmer » s'il a une proposition lue, sinon « Tee à choisir » s'il a des tees lus, sinon « Parcours SGT à choisir » s'il a des candidats, sinon « Saisie manuelle ».

#### Scenario: Proposition qui revient
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144 depuis la proposition du tee Red
- **WHEN** l'utilisateur touche « Retirer la rating »
- **THEN** la ligne passe dans « À régler » avec « Sans rating » et « Proposition à confirmer » ; rouverte, elle propose « 71,4 / 144 », « Tee Red, lu sur la carte SGT »

#### Scenario: Rating saisie sans recherche
- **GIVEN** « PAYNES VALLEY / Blue » saisi à la main avant toute recherche
- **WHEN** l'utilisateur retire la rating
- **THEN** la ligne passe dans « À régler » avec « Sans rating » et « Saisie manuelle »

### Requirement: Actions de recherche refusées
Une confirmation sans proposition lue MUST être refusée avec « Aucune proposition à confirmer », un tee absent des tees lus avec « Tee absent de la carte SGT », un candidat absent des candidats avec « Parcours SGT absent des candidats », sans rien changer. Une action qui vise une ligne de rating inconnue MUST répondre 404 sans rien changer.

#### Scenario: Confirmation sans proposition
- **GIVEN** « CALA NOVA / White » « Introuvable sur SGT »
- **WHEN** une demande de confirmation vise ce parcours
- **THEN** elle est refusée avec « Aucune proposition à confirmer » et rien ne change

#### Scenario: Tee inconnu
- **GIVEN** « BETHPAGE BLACK / Gold » en « Tee à choisir » avec les tees lus de la carte SGT 30
- **WHEN** une demande retient le tee « Gold »
- **THEN** elle est refusée avec « Tee absent de la carte SGT » et rien ne change

#### Scenario: Candidat inconnu
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre les parcours SGT 477 et 1951
- **WHEN** une demande choisit le parcours SGT 30
- **THEN** elle est refusée avec « Parcours SGT absent des candidats » et rien ne change

#### Scenario: Ligne inconnue
- **WHEN** une demande de relance vise un identifiant de ligne de rating qui n'existe pas
- **THEN** elle reçoit une réponse 404 et rien ne change

### Requirement: Actions de recherche nommées par parcours
Sur la page Parcours, chaque action de la recherche SHALL porter un nom accessible qui nomme son parcours et ses tees, ou son candidat : « Confirmer 71,4 / 144 pour BETHPAGE BLACK / Red », « Retenir le tee White pour BETHPAGE BLACK / Gold », « Choisir Sanctuary (Sedalia, CO) », « Relancer la recherche pour BETHPAGE BLACK / Red ». La page MUST NOT défiler horizontalement à 320 px, avec des candidats ou des tees lus.

#### Scenario: Noms accessibles
- **GIVEN** « BETHPAGE BLACK / Red » en « Proposition à confirmer » à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses` et touche « BETHPAGE BLACK · Red »
- **THEN** les boutons de la ligne s'appellent « Confirmer 71,4 / 144 pour BETHPAGE BLACK / Red » et « Relancer la recherche pour BETHPAGE BLACK / Red »

#### Scenario: Téléphone avec candidats
- **GIVEN** « SANCTUARY COVE / Blue » avec deux candidats
- **WHEN** l'utilisateur ouvre `/courses` sur un écran de 320 px et touche « SANCTUARY COVE · Blue »
- **THEN** chaque candidat s'empile sous le parcours, et la page ne défile pas horizontalement

### Requirement: Actions de recherche protégées
Les actions de la recherche (confirmer, retenir un tee, choisir un candidat, relancer) SHALL exiger la session du code d'accès.

#### Scenario: Sans session
- **GIVEN** un navigateur sans session
- **WHEN** il envoie une confirmation, un choix de tee, un choix de candidat ou une relance
- **THEN** il est redirigé vers `/login` et rien ne change

### Requirement: Mise en page de la page Parcours
À 390 px, la page Parcours SHALL suivre le design d'une page de section, de haut en bas : rangée du haut « Golf » (lien vers l'accueil) avec le nombre de parcours à droite, titre « Parcours », slope moyen, champ de recherche, groupe « À régler », groupe « Confirmés » avec son tri, ses lignes et sa pagination, puis le lien « Comment l’index est calculé ».

#### Scenario: Rangée du haut
- **GIVEN** 25 parcours connus
- **WHEN** l'utilisateur ouvre `/courses` à 390 px
- **THEN** la rangée du haut montre « Golf », lien vers l'accueil, et « 25 PARCOURS » à droite, sans lien de retour, et le titre « Parcours » commence 22 px sous la rangée

#### Scenario: En-tête d'un bloc
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144, joué 1 fois
- **WHEN** l'utilisateur ouvre `/courses` à 390 px
- **THEN** la ligne a 14 px de marge verticale et un filet dessous ; « BETHPAGE BLACK » est en Geist 600, 17 px, suivi de « · Red » en graisse 400 grise, « 144 » à droite en Geist Mono 500, 20 px ; dessous, la barre de 6 px, puis la méta en Geist Mono 500, 12 px, gris, et le chevron à droite

#### Scenario: Saisie
- **WHEN** l'utilisateur ouvre la ligne d'un parcours à 390 px
- **THEN** les champs « RATING » (indication « ex. 71,4 ») et « SLOPE » (indication « ex. 144 ») et le bouton plein « Enregistrer » sont sur une rangée de 48 px, en deux colonnes égales et une colonne au contenu, espacées de 8 px ; le texte des champs est en Geist Mono 500, 16 px

#### Scenario: Liens d'action
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144
- **WHEN** l'utilisateur ouvre sa ligne
- **THEN** « Relancer la recherche » et « Retirer la rating » s'affichent sous la saisie en liens soulignés, Geist 500, 13 px, gris, de 40 px de haut, et gardent leurs noms accessibles qui nomment le parcours et ses tees

#### Scenario: Téléphone étroit
- **GIVEN** un parcours ouvert dans chaque groupe, l'un après l'autre
- **WHEN** l'utilisateur ouvre `/courses` à 320 px
- **THEN** le slope moyen, la recherche, les trois tris et la pagination tiennent dans l'écran, et la page ne défile pas horizontalement

### Requirement: Recherche SGT dans le bloc d'un parcours
Une ligne de « À régler » SHALL montrer sous sa méta le statut de la recherche en pastille d'état, puis sa note. Ouverte, elle SHALL montrer au-dessus de la saisie tout ce que la recherche sur Simulator Golf Tour a trouvé (spec ci-dessus, « Statuts de la recherche » et « Parcours SGT et proposition sur la page Parcours ») : parcours SGT et ses liens, proposition, tees lus ou candidats et leurs actions. Une ligne de « Confirmés » montre, ouverte, son parcours SGT et ses liens.

#### Scenario: Couleur des statuts
- **WHEN** la page Parcours affiche les statuts de recherche
- **THEN** « Recherche en cours » est en `oklch(0.8 0.12 200)` ; « Proposition à confirmer », « Parcours SGT à choisir » et « Tee à choisir » en ambre `oklch(0.78 0.16 60)` ; « Recherche échouée » en `oklch(0.7 0.17 25)` ; « Saisie manuelle » et « Introuvable sur SGT » en pastille neutre ; la note suit en Geist 400, 13 px, gris

#### Scenario: Parcours SGT et liens
- **GIVEN** un parcours SGT retenu
- **WHEN** l'utilisateur ouvre sa ligne à 390 px
- **THEN** « SGT : {nom} » est en Geist 500, 14 px, son lieu en gris, et « Carte SGT » et « The Course View » sont des liens soulignés, Geist 500, 13 px, gris, de 40 px de haut

#### Scenario: Lignes de choix
- **GIVEN** des tees lus ou des candidats SGT
- **WHEN** l'utilisateur ouvre la ligne du parcours à 390 px
- **THEN** chaque tee ou candidat occupe une ligne de 52 px séparée par un filet `oklch(0.21 0.006 260)`, avec un bouton à contour de 44 px

#### Scenario: Proposition à confirmer
- **GIVEN** la recherche de « BETHPAGE BLACK / Red » aboutie sur le parcours SGT 30, sans rating
- **WHEN** l'utilisateur ouvre `/courses` à 390 px, puis touche « BETHPAGE BLACK · Red »
- **THEN** la ligne fermée montre « Sans rating » et la pastille ambre « Proposition à confirmer » ; ouverte, elle montre « SGT : Bethpage Black » et « Farmingdale, NY », les liens « Carte SGT » et « The Course View », puis « 71,4 / 144 » en Geist Mono 500, 24 px, « Tee Red, lu sur la carte SGT » dessous et le bouton plein « Confirmer » de 44 px, au-dessus de la saisie

#### Scenario: Recherche en cours
- **GIVEN** « CALANOVA GOLF CLUB / Yellow » en « Recherche en cours »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne fermée montre la pastille « Recherche en cours », texte `oklch(0.8 0.12 200)` sur fond `oklch(0.8 0.12 200 / 0.15)`, et l'indicateur d'attente à côté

#### Scenario: Candidats à 320 px
- **GIVEN** « SANCTUARY COVE / Blue » à choisir entre « Sanctuary » et « The Pines Sanctuary Cove »
- **WHEN** l'utilisateur ouvre sa ligne sur un écran de 320 px
- **THEN** chaque candidat occupe sa ligne avec son lieu, « Par 72 », son lien « Carte SGT » et le bouton « Choisir », et la page ne défile pas horizontalement

#### Scenario: Recherche échouée
- **GIVEN** « PAYNES VALLEY / Blue » en « Recherche échouée » avec la note « SGT injoignable »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la ligne fermée montre la pastille rouge « Recherche échouée » et « SGT injoignable » en gris ; ouverte, elle propose « Relancer la recherche » sous la saisie

### Requirement: Noms longs dans les résultats SGT
Dès 320 px, sur la page Parcours, le nom d'un tee, celui d'un parcours SGT et son lieu SHALL se lire en entier, sur plusieurs lignes et à l'intérieur d'un mot s'il le faut. Une rating et son slope (« 77,1 / 155 ») MUST rester sur une même ligne.

#### Scenario: Lieu sans espace
- **GIVEN** un candidat situé à « Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales »
- **WHEN** l'utilisateur ouvre `/courses` à 320 px et touche ce parcours
- **THEN** le lieu se lit en entier, et « Carte SGT » et « Choisir » sont dans l'écran

#### Scenario: Tee au nom long
- **GIVEN** un tee lu « Championship/Tournament Men Combo Blue-White » à 77,1 / 155
- **WHEN** l'utilisateur ouvre `/courses` à 320 px et touche ce parcours
- **THEN** le nom du tee passe à la ligne et « 77,1 / 155 » tient sur une ligne

#### Scenario: Proposition au nom long
- **GIVEN** une proposition du tee « Championship/Tournament Men Combo » à 77,1 / 155
- **WHEN** l'utilisateur ouvre `/courses` à 320 px et touche ce parcours
- **THEN** « 77,1 / 155 » tient sur une ligne et « Confirmer » est dans l'écran

### Requirement: Groupes de la page Parcours
La page Parcours SHALL ranger les parcours en deux groupes, chacun avec son nombre à droite : « À régler », en ambre, pour tout parcours dont la recherche n'est pas « Confirmé », puis « Confirmés ». « À régler » suit l'ordre du nom puis des tees, sans tenir compte de la casse, et rappelle « Une valeur ne compte dans les index qu’une fois confirmée. ». Un groupe vide MUST NOT s'afficher.

#### Scenario: Tout est confirmé
- **GIVEN** 25 parcours confirmés
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page montre « Confirmés », 25, et ni « À régler » ni son rappel

#### Scenario: Parcours à régler en tête
- **GIVEN** « BETHPAGE BLACK / Red » confirmé, « PAYNES VALLEY / Blue » en « Proposition à confirmer » et « CALA NOVA / White » « Introuvable sur SGT »
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** « À régler », 2, liste « CALA NOVA · White » puis « PAYNES VALLEY · Blue », au-dessus de « Confirmés », 1

#### Scenario: Parcours sans ligne de rating
- **GIVEN** « THE SANCTUARY / White » sans ligne de rating
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** il est dans « À régler » avec « Sans rating », sans pastille de statut

### Requirement: Slope moyen des parcours
La page Parcours SHALL afficher sous son titre la moyenne, arrondie à l'entier, des slopes de tous les parcours qui ont une rating, un par parcours et tees, avec « slope moyen de vos parcours. 113 est la difficulté standard. ». La recherche MUST NOT changer cette valeur. Sans aucune rating, ni la valeur ni son texte ne s'affichent.

#### Scenario: Moyenne arrondie
- **GIVEN** trois parcours aux slopes 144, 131 et 120, et un quatrième sans rating
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page affiche « 132 »

#### Scenario: Aucune rating
- **GIVEN** un seul parcours, sans rating
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** la page ne montre ni slope moyen ni « 113 est la difficulté standard. »

### Requirement: Barre de slope
La ligne d'un parcours qui a une rating SHALL dessiner son slope sur une barre qui va de 55 à 155, avec une marque à 113. La barre est masquée aux lecteurs d'écran : le slope est écrit à côté. À l'ouverture de la page, les barres SHALL grandir depuis la gauche en 600 ms ; un tri, une recherche, un changement de page ou de groupe MUST NOT rejouer cette entrée. Sous mouvement réduit, elles sont entières dès la première image.

#### Scenario: Longueur de la barre
- **GIVEN** « BETHPAGE BLACK / Red » à 144 et « PALMILLA BEACH GOLF CLUB / Blue » à 108
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** leurs barres remplissent 89 % et 53 % de la largeur, et la marque est à 58 % sur les deux

#### Scenario: Tri sans entrée
- **GIVEN** la page Parcours ouverte depuis plus d'une seconde
- **WHEN** l'utilisateur touche « Nom »
- **THEN** les barres s'affichent entières d'un coup

### Requirement: Ouverture de la ligne d'un parcours
Toucher la ligne d'un parcours SHALL ouvrir son détail sur place, et la toucher de nouveau le referme. Une seule ligne est ouverte à la fois, sauf celles que garde « Ligne en attente de réponse » ; aucune ne l'est à l'arrivée sur la page. Refermer une ligne abandonne la saisie non enregistrée. Un parcours qui change de groupe MUST se refermer.

#### Scenario: Une ligne à la fois
- **GIVEN** la ligne de « BETHPAGE BLACK · Red » ouverte
- **WHEN** l'utilisateur touche « PAYNES VALLEY · Blue »
- **THEN** la ligne de « PAYNES VALLEY · Blue » s'ouvre et celle de « BETHPAGE BLACK · Red » se referme

#### Scenario: Champs pré-remplis
- **GIVEN** « BETHPAGE BLACK / Red » confirmé à 71,4 / 144 et « PAYNES VALLEY / Blue » sans rating
- **WHEN** l'utilisateur ouvre l'une puis l'autre ligne
- **THEN** les champs de la première contiennent « 71,4 » et « 144 », ceux de la seconde sont vides

#### Scenario: Clavier et lecteur d'écran
- **WHEN** l'utilisateur atteint « BETHPAGE BLACK · Red » au clavier et appuie sur Entrée
- **THEN** la ligne s'ouvre, et son bouton passe de « réduit » à « développé »

#### Scenario: Proposition confirmée
- **GIVEN** la ligne ouverte de « PAYNES VALLEY · Blue » dans « À régler »
- **WHEN** l'utilisateur touche « Confirmer » et que le serveur répond
- **THEN** le parcours est dans « Confirmés », refermé, « Rating confirmée. » s'affiche, et la page n'a pas défilé

#### Scenario: Correction d'un parcours confirmé
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red », confirmé à 71,4 / 144
- **WHEN** l'utilisateur enregistre 70,0 et 130
- **THEN** la ligne reste ouverte et montre le slope 130 et « Rating 70,0 »

### Requirement: Focus d'une ligne refermée
Quand la réponse à une écriture referme sa ligne, ou qu'une ligne refermée quitte la page affichée, le focus SHALL passer au titre « Parcours », sans faire défiler la page, s'il était dans cette ligne ou sur aucun élément. S'il est ailleurs, il MUST NOT bouger.

#### Scenario: Confirmation sans autre geste
- **GIVEN** la ligne ouverte de « PAYNES VALLEY · Blue » dans « À régler »
- **WHEN** l'utilisateur touche « Confirmer » et que le serveur répond
- **THEN** le focus est sur le titre « Parcours », et la page n'a pas défilé

#### Scenario: Confirmation reçue pendant une frappe
- **GIVEN** la confirmation de « PAYNES VALLEY / Blue » sans réponse, et « 70 » tapé dans « Rating » de « BETHPAGE BLACK / Red », ouverte depuis
- **WHEN** le serveur répond
- **THEN** « PAYNES VALLEY · Blue » est dans « Confirmés », refermée, et le champ « Rating » de « BETHPAGE BLACK / Red » garde « 70 » et le focus

### Requirement: Ligne en attente de réponse
Une ligne dont une écriture attend sa réponse SHALL rester ouverte jusqu'à elle, même si l'utilisateur la touche ou en ouvre une autre. Si l'écriture est refusée, sous un champ ou par un message passager, ou échoue, la ligne reste ouverte avec sa saisie (sauf « Parcours modifié ailleurs pendant une saisie »), et ouvrir ou enregistrer une autre ligne MUST NOT la refermer. La toucher alors la referme et abandonne la saisie, comme une recherche, un tri ou un changement de page.

#### Scenario: Refus après l'ouverture d'une autre ligne
- **GIVEN** l'enregistrement de 71,4 et 160 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** l'utilisateur touche « PAYNES VALLEY · Blue », puis que le serveur refuse
- **THEN** les deux lignes sont ouvertes, et « Slope entre 55 et 155 » s'affiche sous le slope de « BETHPAGE BLACK / Red »

#### Scenario: Confirmation refusée après l'ouverture d'une autre ligne
- **GIVEN** « PAYNES VALLEY / Blue » en « Proposition à confirmer » à l'écran, sa recherche relancée depuis un autre appareil, « 70 » tapé dans sa « Rating », et sa confirmation sans réponse
- **WHEN** l'utilisateur touche « BETHPAGE BLACK · Red », puis que le serveur refuse
- **THEN** « Aucune proposition à confirmer » s'affiche, les deux lignes sont ouvertes, « PAYNES VALLEY · Blue » garde « 70 », et les boutons d'envoi redeviennent actifs

#### Scenario: Ligne touchée pendant son attente
- **GIVEN** l'enregistrement de 71,4 et 160 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** l'utilisateur touche « BETHPAGE BLACK · Red », puis que le serveur refuse
- **THEN** la ligne est restée ouverte, avec « 160 » et « Slope entre 55 et 155 »

#### Scenario: Ligne refusée puis refermée
- **GIVEN** « BETHPAGE BLACK / Red » à 71,4 / 144, dont la saisie de 160 vient d'être refusée
- **WHEN** l'utilisateur touche « BETHPAGE BLACK · Red », puis la touche de nouveau
- **THEN** la ligne se referme, puis se rouvre avec « 71,4 » et « 144 », sans message

#### Scenario: Autre ligne enregistrée après un refus
- **GIVEN** la saisie de 160 refusée pour « BETHPAGE BLACK / Red », et « PAYNES VALLEY · Blue » ouverte ensuite
- **WHEN** l'utilisateur enregistre 72,0 et 130 pour « PAYNES VALLEY / Blue » et que le serveur accepte
- **THEN** la ligne de « BETHPAGE BLACK · Red » est toujours ouverte, avec « 160 » et « Slope entre 55 et 155 »

#### Scenario: Réussite après l'ouverture d'une autre ligne
- **GIVEN** la correction de « BETHPAGE BLACK / Red » à 70,0 et 130 sans réponse, et « PAYNES VALLEY · Blue » ouverte depuis
- **WHEN** le serveur accepte
- **THEN** « BETHPAGE BLACK · Red » se referme avec le slope 130, et « PAYNES VALLEY · Blue » reste ouverte

#### Scenario: Écriture sans réponse du serveur
- **GIVEN** l'enregistrement de 70,0 et 130 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** le réseau tombe et que l'envoi échoue
- **THEN** la ligne reste ouverte avec « 70,0 » et « 130 », et « Enregistrer » redevient actif

### Requirement: Parcours modifié ailleurs pendant une saisie
Quand la réponse à une écriture refusée montre un parcours modifié depuis un autre appareil, l'état reçu SHALL l'emporter sur la saisie : la ligne se referme si le parcours a changé de groupe, et ses champs repartent de sa rating si elle a changé.

#### Scenario: Retrait refusé d'une rating déjà retirée
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red » dans « Confirmés », sa rating retirée depuis un autre appareil
- **WHEN** l'utilisateur touche « Retirer la rating » et que le serveur refuse
- **THEN** « Parcours déjà sans rating » s'affiche, et le parcours est dans « À régler », refermé, avec « Sans rating »

#### Scenario: Rating corrigée ailleurs
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red » à 71,4 / 144, corrigé à 70,0 / 130 depuis un autre appareil
- **WHEN** l'utilisateur enregistre 71,4 et 160, et que le serveur refuse
- **THEN** la ligne reste ouverte avec le slope 130, et ses champs contiennent « 70,0 » et « 130 »

### Requirement: Une écriture à la fois
Pendant qu'une écriture de la page Parcours attend sa réponse, les boutons d'envoi de toutes les lignes, la recherche, le tri et la pagination MUST être désactivés, et Entrée dans un champ n'envoie rien. Les autres lignes SHALL pouvoir s'ouvrir, se refermer et se remplir. Cette attente finit à la réponse, ou quand l'envoi échoue.

#### Scenario: Seconde écriture pendant une attente
- **GIVEN** l'enregistrement de 71,4 et 160 pour « BETHPAGE BLACK / Red », sans réponse
- **WHEN** l'utilisateur ouvre « PAYNES VALLEY · Blue », tape 72,0 et 130, et appuie sur Entrée
- **THEN** rien ne part : « Enregistrer », « Confirmer » et « Relancer la recherche » de « PAYNES VALLEY / Blue » sont désactivés ; après le refus de « BETHPAGE BLACK / Red », ils sont actifs, et les champs contiennent toujours « 72,0 » et « 130 »

#### Scenario: Tri pendant une écriture
- **WHEN** une écriture attend sa réponse
- **THEN** les trois tris, le champ de recherche et les flèches de page sont désactivés, puis redeviennent actifs à la réponse

### Requirement: Tri des parcours confirmés
Le groupe « Confirmés » SHALL proposer trois tris exclusifs : « Difficulté », choisi à l'arrivée, du slope le plus haut au plus bas, puis de la rating la plus haute à la plus basse ; « Récents », du dernier round joué au plus ancien ; « Nom ». À égalité, l'ordre du nom puis des tees s'applique, sans tenir compte de la casse. Sous « Récents », la date du dernier round remplace le nombre de rounds. Un tri revient à la première page et referme les lignes ouvertes.

#### Scenario: Difficulté et égalité de slope
- **GIVEN** « ROYAL NEW KENT / Red » à 67,8 / 134, « CALANOVA GOLF CLUB / Yellow » à 70,8 / 134 et « BETHPAGE BLACK / Red » à 71,4 / 144
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** l'ordre est « BETHPAGE BLACK », « CALANOVA GOLF CLUB », « ROYAL NEW KENT »

#### Scenario: Récents
- **GIVEN** « BETHPAGE BLACK / Red » joué le 2026-10-17 et le 2026-03-02, et « TUALATIN COUNTRY CLUB / White » le 2026-12-20
- **WHEN** l'utilisateur touche « Récents »
- **THEN** « TUALATIN COUNTRY CLUB » passe devant, et la méta de « BETHPAGE BLACK » finit par « 17.10.2026 »

#### Scenario: À régler garde son ordre
- **WHEN** l'utilisateur change de tri
- **THEN** l'ordre du groupe « À régler » ne change pas

### Requirement: Recherche dans la page Parcours
La page Parcours SHALL filtrer les deux groupes à chaque frappe dans « Chercher un parcours ». Un parcours reste affiché quand chaque mot tapé se trouve dans son nom, ses tees, son nom SGT ou son lieu SGT, sans tenir compte de la casse, des accents ni de la forme de l'apostrophe. Le nombre de chaque groupe suit le filtre et le nombre de parcours trouvés est annoncé. La frappe revient à la première page, referme les lignes ouvertes, et MUST NOT envoyer aucune requête.

#### Scenario: Accent et lieu
- **GIVEN** « MEMPHREMAGOG GOLF CLUB / Green », lieu SGT « Magog, Quebec, Canada », et « BETHPAGE BLACK / Red »
- **WHEN** l'utilisateur tape « québec »
- **THEN** seul « MEMPHREMAGOG GOLF CLUB · Green » reste, et aucune requête ne part

#### Scenario: Deux mots
- **GIVEN** « PAYNES VALLEY / Blue », « PAYNES VALLEY / White » et « HUNTERS POINT / Blue »
- **WHEN** l'utilisateur tape « blue pay »
- **THEN** seul « PAYNES VALLEY · Blue » reste

#### Scenario: Aucun résultat
- **WHEN** l'utilisateur tape « zzz »
- **THEN** les deux groupes, le tri et la pagination disparaissent, et la page affiche « Aucun parcours pour « zzz ». »

#### Scenario: Recherche effacée
- **GIVEN** « québec » dans le champ
- **WHEN** l'utilisateur touche « Effacer la recherche »
- **THEN** le champ est vide et garde le focus, et tous les parcours reviennent

### Requirement: Pagination des parcours confirmés
Au-delà de dix parcours confirmés affichables, le groupe SHALL en montrer dix par page, avec « 1–10 sur 25 » entre les boutons « Page précédente » et « Page suivante », de 44 px. Le bouton sans page à montrer est désactivé. Changer de page SHALL refermer les lignes ouvertes et ramener le titre « Confirmés », avec le focus, en haut de l'écran sans animation. Le groupe « À régler » MUST NOT être paginé.

#### Scenario: Trois pages
- **GIVEN** 25 parcours confirmés
- **WHEN** l'utilisateur touche « Page suivante » deux fois
- **THEN** la page montre 5 parcours et « 21–25 sur 25 », et « Page suivante » est désactivé

#### Scenario: Dix parcours
- **GIVEN** 10 parcours confirmés
- **WHEN** l'utilisateur ouvre `/courses`
- **THEN** les 10 parcours s'affichent, sans pagination

#### Scenario: Recherche depuis la troisième page
- **GIVEN** la troisième page affichée
- **WHEN** l'utilisateur tape une recherche qui garde 12 parcours confirmés
- **THEN** la page montre « 1–10 sur 12 »

### Requirement: Page affichée et parcours ouvert
La page affichée SHALL suivre le parcours confirmé qu'on vient d'ouvrir quand son rang change. Refermer cette ligne, en ouvrir une autre ou retirer sa rating MUST NOT changer la page affichée. Si elle n'existe plus, la dernière s'affiche. Une ligne en attente ou refusée reste affichée, en plus des dix, même quand son rang passe sur une autre page ; refermée, elle rejoint sa page.

#### Scenario: Correction qui change le rang
- **GIVEN** 25 parcours confirmés triés par difficulté, et la ligne ouverte du premier, à 144
- **WHEN** l'utilisateur corrige son slope à 100, le plus bas du groupe
- **THEN** la page montre « 21–25 sur 25 », avec ce parcours encore ouvert

#### Scenario: Parcours corrigé puis refermé
- **GIVEN** « 21–25 sur 25 » affiché après cette correction, avec le parcours corrigé ouvert
- **WHEN** l'utilisateur referme sa ligne, ou ouvre à la place une ligne de « À régler »
- **THEN** la page montre toujours « 21–25 sur 25 », avec le parcours corrigé, refermé

#### Scenario: Parcours corrigé puis retiré
- **GIVEN** « 21–25 sur 25 » affiché après cette correction, avec le parcours corrigé ouvert
- **WHEN** l'utilisateur touche « Retirer la rating » et que le serveur répond
- **THEN** le parcours est dans « À régler », refermé, et la page montre « 21–24 sur 24 »

#### Scenario: Ligne refusée et page qui change
- **GIVEN** 25 parcours confirmés triés par difficulté, le premier, « BETHPAGE BLACK / Red », avec sa saisie de 160 refusée, et « PAYNES VALLEY · Blue » ouverte sur la même page
- **WHEN** l'utilisateur corrige « PAYNES VALLEY / Blue » à 100, le plus bas du groupe, puis referme « BETHPAGE BLACK · Red »
- **THEN** la page passe à « 21–25 sur 25 » avec « BETHPAGE BLACK · Red » au-dessus, ouverte sur « 160 » et « Slope entre 55 et 155 » ; refermée, elle quitte cette page, « 21–25 sur 25 » reste, et le focus est sur « Parcours »

#### Scenario: Dernière page vidée
- **GIVEN** 11 parcours confirmés, et la deuxième page affichée
- **WHEN** l'utilisateur retire la rating du seul parcours de cette page
- **THEN** la page montre les 10 parcours restants, sans pagination

### Requirement: IA en panne pendant une recherche
Quand la seconde tentative d'une recherche échoue sur une erreur de l'IA, ou dépasse les 120 secondes de la recherche pendant la lecture de la carte, le système SHALL mettre le parcours en « Recherche échouée » avec la note « Lecture IA indisponible ». Dans ces deux cas, il MUST NOT afficher « SGT injoignable ». Toute autre panne de la seconde tentative garde la note « SGT injoignable ». La saisie à la main et « Relancer la recherche » MUST rester possibles.

#### Scenario: Deux pannes de l'IA
- **GIVEN** Simulator Golf Tour répond et le parcours de « BETHPAGE BLACK / Red » est trouvé
- **WHEN** l'IA répond par une erreur HTTP 529 aux deux tentatives
- **THEN** la page Parcours montre « Recherche échouée » et « Lecture IA indisponible », et la ligne ouverte propose la saisie à la main et « Relancer la recherche »

#### Scenario: Clé d'API refusée
- **WHEN** l'IA répond par une erreur HTTP 401 aux deux tentatives
- **THEN** la note est « Lecture IA indisponible »

#### Scenario: Panne passagère de l'IA
- **WHEN** l'IA échoue à la première tentative, puis lit la carte à la seconde
- **THEN** la recherche aboutit comme si aucune erreur n'avait eu lieu

#### Scenario: IA puis Simulator Golf Tour
- **WHEN** l'IA échoue à la première tentative, et la carte de Simulator Golf Tour répond par une erreur HTTP 503 à la seconde
- **THEN** la note est « SGT injoignable »

#### Scenario: Simulator Golf Tour puis IA
- **WHEN** la liste de Simulator Golf Tour répond par une erreur HTTP 503 à la première tentative, et l'IA échoue à la seconde
- **THEN** la note est « Lecture IA indisponible »

#### Scenario: Recherche arrêtée au bout de 120 secondes
- **GIVEN** Simulator Golf Tour a répondu
- **WHEN** la seconde tentative est arrêtée au bout de 120 secondes alors que l'IA lit la carte
- **THEN** la note est « Lecture IA indisponible »

#### Scenario: Panne d'une autre origine
- **WHEN** la seconde tentative échoue sur une erreur qui ne vient ni de l'IA ni de Simulator Golf Tour, comme une erreur de la base de données
- **THEN** la note est « SGT injoignable »

### Requirement: Nom de parcours impossible à comparer
Un nom sans lettre latine ni chiffre SHALL ne correspondre à aucun autre, qu'il vienne du round ou de la liste de Simulator Golf Tour. Un « & » MUST NOT compter comme une lettre, même s'il se compare comme « and » dans les autres noms. Un tel parcours finit en « Introuvable sur SGT », sans candidat ; la saisie à la main reste possible.

#### Scenario: Round au nom non latin
- **GIVEN** Simulator Golf Tour liste plusieurs parcours par 72
- **WHEN** la recherche porte sur « 東京 / White », par 72
- **THEN** le parcours est « Introuvable sur SGT », sans parcours à choisir

#### Scenario: Round au nom non latin avec « & »
- **GIVEN** Simulator Golf Tour liste « Diamond Hawk Golf Course & Pub », par 72
- **WHEN** la recherche porte sur « 東京 & 大阪 / White », par 72
- **THEN** le parcours est « Introuvable sur SGT », sans parcours à choisir

#### Scenario: Round au nom fait de ponctuation
- **WHEN** la recherche porte sur « — / White », par 72
- **THEN** le parcours est « Introuvable sur SGT »

#### Scenario: Parcours SGT au nom non latin
- **GIVEN** Simulator Golf Tour liste un parcours « 東京 », par 72
- **WHEN** la recherche porte sur « CALA NOVA / White », par 72, sans nom égal ni qui se contient
- **THEN** le parcours est « Introuvable sur SGT », et « 東京 » n'est pas proposé

#### Scenario: Parcours SGT au nom non latin avec « & »
- **GIVEN** Simulator Golf Tour liste un parcours « 東京 & 大阪 », par 72
- **WHEN** la recherche porte sur « HIGHLAND LINKS / White », par 72, sans nom égal ni qui se contient
- **THEN** le parcours est « Introuvable sur SGT », et « 東京 & 大阪 » n'est pas proposé

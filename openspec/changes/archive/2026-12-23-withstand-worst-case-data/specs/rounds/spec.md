# Spec Delta

## MODIFIED Requirements

### Requirement: Carte de score d'un round
La page d'un round SHALL afficher la carte de score en une rangée par trou : numéro, « P{par} · {index} », puis le score de chaque joueur dans l'ordre de la carte, sous un en-tête qui donne les cinq premières lettres de chaque nom en capitales (« Noms distincts sur la carte »). Une rangée « ALLER · PAR {n} » suit le trou 9, « RETOUR · PAR {n} » et « TOTAL · PAR {n} » suivent le trou 18, avec les sommes de chaque joueur. Les scores portent les marques de score, expliquées par une légende.

#### Scenario: Carte du round de référence
- **WHEN** l'utilisateur ouvre le round BETHPAGE BLACK / Red du 17 octobre 2026
- **THEN** la rangée du trou 1 montre « 1 », « P4 · 8 » et « 5 » pour Gab ; « ALLER · PAR 36 » montre 38 pour Gab, « RETOUR · PAR 35 » 34, « TOTAL · PAR 71 » 72, et Manu a 88 en total

#### Scenario: Marques sur la carte
- **WHEN** la carte du round de référence s'affiche
- **THEN** le « 4 » de Gab au trou 7 (par 5) porte la marque birdie et son « 5 » au trou 1 (par 4) la marque bogey

#### Scenario: Carte sur téléphone
- **WHEN** l'utilisateur ouvre à 320 puis 390 px un round de 4 joueurs
- **THEN** chaque rangée montre le trou, le par, l'index et les quatre scores, l'en-tête montre les quatre noms, la page ne défile pas horizontalement, et la carte ne défile dans son cadre qu'à 320 px

#### Scenario: Légende
- **WHEN** la carte s'affiche
- **THEN** une légende sous la carte montre « EAGLE », « BIRDIE », « BOGEY » et « DOUBLE + », chacun avec sa marque

## ADDED Requirements

### Requirement: Noms distincts sur la carte
Sur la carte de score d'un round, des joueurs dont les cinq premières lettres sont identiques en capitales SHALL porter chacun leurs trois premières lettres, « … », puis la première lettre qui diffère de tous les autres d'entre eux. Seuls lettres et chiffres comptent pour trouver cette lettre. Un nom qui n'en a pas garde ses cinq premières lettres, comme les autres joueurs du round. Une colonne ainsi abrégée MUST être annoncée par le nom complet du joueur.

#### Scenario: Deux prénoms composés
- **GIVEN** un round de Jean-François, Jean-Philippe et Manu
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête de la carte montre « JEA…F », « JEA…P » et « MANU », et les lecteurs d'écran annoncent les deux premières colonnes « Jean-François » et « Jean-Philippe »

#### Scenario: Un seul prénom composé
- **GIVEN** un round de Jean-François et Gab
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « JEAN- » et « GAB »

#### Scenario: Trois noms semblables
- **GIVEN** un round de Jean-François, Jean-Philippe et Jean-Paul
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « JEA…F », « JEA…H » et « JEA…A » : Jean-Philippe et Jean-Paul partagent encore le « P »

#### Scenario: Nom contenu dans un autre
- **GIVEN** un round de Philippe et Philippe R
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « PHILI » et « PHI…R »

#### Scenario: Trait d'union et espace
- **GIVEN** un round de Marie-Ève et Marie Claude
- **WHEN** l'utilisateur ouvre le round
- **THEN** l'en-tête montre « MAR…È » et « MAR…C »

#### Scenario: Quatre joueurs à 320 px
- **GIVEN** un round de quatre joueurs dont Jean-François et Jean-Philippe
- **WHEN** l'utilisateur ouvre le round à 320 px
- **THEN** « JEA…F » et « JEA…P » sont entiers dans leurs colonnes de 44 px

### Requirement: Noms longs sur la page Rounds
Dès 320 px, dans une ligne de la page Rounds, la colonne « 1ER NET » SHALL faire au plus 100 px de large et MUST NOT recouvrir le parcours ni sortir de l'écran. Des ex æquo y passent à la ligne entre deux noms. Un nom de joueur trop long se coupe par « … », jamais son brut. Le parcours et ses tees passent à la ligne, à l'intérieur d'un mot s'il le faut.

#### Scenario: Gagnant au nom long
- **GIVEN** un round sur « THE NATIONAL GOLF LINKS OF AMERICA » gagné par Papadimitrakopoulos-Konstantinidis, avec 104 brut
- **WHEN** l'utilisateur ouvre `/rounds` à 390 puis 320 px
- **THEN** le gagnant finit par « … » sous « 1ER NET », le parcours se lit en entier à sa gauche, « 104 » est entier, et rien ne sort de l'écran

#### Scenario: Trois ex æquo
- **GIVEN** un round gagné à égalité par Jo, Jean-Philippe et Jean-François Beauchemin-Lévesque
- **WHEN** l'utilisateur ouvre `/rounds` à 320 px
- **THEN** la colonne montre « Jo, », « Jean-Philippe, », puis le troisième nom coupé par « … », sur trois lignes

#### Scenario: Parcours sans espace
- **GIVEN** un round sur « LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL »
- **WHEN** l'utilisateur ouvre `/rounds` à 320 px
- **THEN** le nom passe à la ligne et se lit en entier

#### Scenario: Noms courts inchangés
- **GIVEN** le round de référence, gagné par Manu
- **WHEN** l'utilisateur ouvre `/rounds` à 390 px
- **THEN** « Gab 72 », « Manu 88 » et « Manu » se lisent chacun sur une ligne, sans « … »

### Requirement: Handicap de jeu négatif au classement net
Au classement net d'un round, un handicap de jeu négatif SHALL s'écrire avec le signe moins typographique, comme tout nombre négatif de l'application : « {brut} − −{n} ».

#### Scenario: Joueur plus
- **GIVEN** un joueur au handicap de jeu de −2 qui joue 70
- **WHEN** l'utilisateur ouvre le round
- **THEN** sa ligne montre « 70 − −2 » et le net « 72 »

### Requirement: Longueur du parcours et des tees dans l'éditeur
Dans l'éditeur de round, les champs « Parcours » et « Tees » SHALL accepter au plus 100 caractères, la limite de l'enregistrement : la frappe et le collage s'y arrêtent.

#### Scenario: Collage trop long
- **WHEN** l'utilisateur colle 120 caractères dans « Parcours »
- **THEN** le champ garde les 100 premiers, et le round peut s'enregistrer

#### Scenario: Limite atteinte
- **WHEN** l'utilisateur saisit des tees de 100 caractères exactement et enregistre une carte cohérente
- **THEN** le round est enregistré avec ces tees

### Requirement: Parcours long dans la feuille de suppression
La feuille « Supprimer ce round ? » SHALL montrer le nom du parcours en entier dès 320 px : un nom sans espace passe à la ligne au lieu de sortir de l'écran.

#### Scenario: Parcours sans espace
- **GIVEN** un round sur « LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL »
- **WHEN** l'utilisateur touche « Supprimer » sur la page du round à 320 px
- **THEN** le nom se lit en entier sur deux lignes, et « Supprimer » et « Annuler » sont visibles

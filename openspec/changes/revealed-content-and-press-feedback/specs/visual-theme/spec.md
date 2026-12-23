# Spec Delta

## ADDED Requirements

### Requirement: Appui sur les boutons
Un bouton actif, plein, à contour ou carré à icône seule, SHALL répondre à l'appui en passant à l'échelle 0,98 en 150 ms (`ease-out`), ou à 0,92 s'il ne porte qu'une icône. Un bouton désactivé MUST NOT bouger. Les liens texte et le retrait d'un alias ne sont pas visés. La rangée des imports à vérifier de l'accueil SHALL répondre comme une ligne de liste. Les contrôles dont « Animations du design » fixe l'appui gardent le leur.

#### Scenario: Bouton d'un formulaire
- **WHEN** l'utilisateur appuie sur « Ajouter » de la page Joueurs
- **THEN** le bouton passe à l'échelle 0,98 en 150 ms, puis revient à 1 en 150 ms quand il relâche

#### Scenario: Lien d'action dessiné en bouton
- **GIVEN** un import « À VÉRIFIER »
- **WHEN** l'utilisateur appuie sur « Vérifier »
- **THEN** le bouton passe à l'échelle 0,98 en 150 ms

#### Scenario: Bouton en pointillé de l'éditeur
- **WHEN** l'utilisateur appuie sur « Ajouter une ligne » dans l'éditeur de round
- **THEN** le bouton passe à l'échelle 0,98 en 150 ms

#### Scenario: Bouton à icône seule
- **WHEN** l'utilisateur appuie sur la corbeille d'un import, carrée de 44 px
- **THEN** elle passe à l'échelle 0,92 en 150 ms

#### Scenario: Bouton désactivé
- **GIVEN** la relance de la lecture d'un import est en cours, ses actions désactivées
- **WHEN** l'utilisateur appuie sur « Relancer la lecture » ou « Ouvrir l'écran de correction vide »
- **THEN** le bouton touché garde l'échelle 1

#### Scenario: Rangée des imports à vérifier
- **GIVEN** deux imports prêts à vérifier
- **WHEN** l'utilisateur appuie sur la rangée « 2 imports à vérifier » de l'accueil
- **THEN** la rangée passe à l'opacité 0,6 en 150 ms

### Requirement: Contenu révélé
Le contenu ajouté à une page déjà ouverte par la fin d'une lecture ou d'une recherche, par le choix des joueurs de la page Coups, par « Modifier » d'un joueur ou par le bloc « Distances » SHALL entrer en passant de l'opacité 0 à 1 et de 6 px plus haut à sa place, en 250 ms (`cubic-bezier(0.2, 0.8, 0.2, 1)`). Sa hauteur MUST NOT être animée. Il MUST répondre au toucher dès la première image. Il disparaît d'un coup.

#### Scenario: Lecture terminée
- **GIVEN** la page Importer ouverte, avec un import « LECTURE… » sans action
- **WHEN** sa lecture se termine et que la liste se recharge
- **THEN** « Vérifier » et la corbeille entrent en 250 ms sous sa ligne, et les autres imports ne rejouent aucune entrée

#### Scenario: Proposition trouvée
- **GIVEN** la page Parcours ouverte, avec « BETHPAGE BLACK · Red » en « Recherche en cours »
- **WHEN** la recherche trouve « Proposition : tee Red, 71,4 / 144 »
- **THEN** le parcours SGT et la proposition entrent ensemble en 250 ms

#### Scenario: Proposition confirmée
- **GIVEN** la proposition de « BETHPAGE BLACK · Red » affichée sous son parcours SGT
- **WHEN** l'utilisateur la confirme
- **THEN** la proposition disparaît d'un coup et le parcours SGT reste en place, sans rejouer son entrée

#### Scenario: Deuxième joueur coché
- **GIVEN** la page Coups avec Gab coché et le message « Choisissez au moins 2 joueurs avec un index. »
- **WHEN** l'utilisateur coche Manu
- **THEN** les blocs de Gab et de Manu entrent en même temps, en 250 ms, à la place du message

#### Scenario: Troisième joueur, puis autre mode
- **GIVEN** les blocs de Gab et de Manu affichés
- **WHEN** l'utilisateur coche Tom, puis passe du mode « Écart » au mode « Complet »
- **THEN** seul le bloc de Tom entre, et le changement de mode ne rejoue aucune entrée

#### Scenario: Modifier un joueur
- **WHEN** l'utilisateur touche « Modifier » sur la ligne de Sean, puis « Fermer »
- **THEN** ses formulaires entrent en 250 ms, puis disparaissent d'un coup

#### Scenario: Bloc Distances rouvert
- **WHEN** l'utilisateur ouvre le bloc « Distances », le replie, puis l'ouvre de nouveau
- **THEN** ses cases entrent en 250 ms à chacune des deux ouvertures

#### Scenario: Navigateur sans prise en charge
- **GIVEN** un navigateur qui ne sait pas animer le contenu d'un bloc repliable
- **WHEN** l'utilisateur ouvre le bloc « Distances »
- **THEN** ses cases s'affichent d'un coup, toutes visibles et utilisables

### Requirement: Contenu présent à l'ouverture de la page
Le contenu déjà présent quand une page s'ouvre MUST suivre la seule entrée de page, sans jouer aussi celle du contenu révélé. Quand l'appareil demande un mouvement réduit, le contenu révélé MUST être opaque et à sa place dès la première image.

#### Scenario: Import déjà prêt
- **GIVEN** un import « À VÉRIFIER »
- **WHEN** l'utilisateur ouvre la page Importer
- **THEN** « Vérifier » arrive avec la page, sans entrée propre

#### Scenario: Distance déjà en problème
- **GIVEN** un import lu avec une distance de 1200 au trou 3
- **WHEN** l'utilisateur ouvre son écran de vérification
- **THEN** le bloc « Distances » est ouvert et ses cases arrivent avec la page, sans entrée propre

#### Scenario: Mouvement réduit
- **GIVEN** un appareil réglé sur le mouvement réduit
- **WHEN** l'utilisateur touche « Modifier » sur la ligne de Sean, puis ouvre le bloc « Distances » de l'éditeur
- **THEN** chaque contenu est opaque et à sa place dès la première image

### Requirement: Changement de couleur d'une pastille d'état
Quand l'état d'une ligne change sans quitter la page, sa pastille SHALL passer du fond et de la couleur de texte de l'ancien état à ceux du nouveau en 300 ms (`ease`). Son texte MUST changer aussitôt.

#### Scenario: De la lecture à la vérification
- **GIVEN** la page Importer ouverte, avec un import « LECTURE… » en cyan
- **WHEN** sa lecture se termine et que la liste se recharge
- **THEN** la pastille dit aussitôt « À VÉRIFIER » et passe du cyan à l'ambre en 300 ms

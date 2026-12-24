# Spec Delta

## MODIFIED Requirements

### Requirement: Pastilles d'état
Les états courts (premier net, provisoire, à vérifier, lecture, confirmé, sans rating, échec) SHALL s'afficher en pastille : Geist Mono 500, 10 ou 12 px, en capitales, rayon 999 px, texte dans la couleur de l'état sur un fond de cette couleur à 15 %. Un état neutre prend le texte gris sur la surface `oklch(0.22 0.006 260)`.

#### Scenario: Premier net
- **WHEN** la page d'un round montre le vainqueur net
- **THEN** sa pastille « 1ER » a le texte `oklch(0.78 0.16 60)` sur le fond `oklch(0.78 0.16 60 / 0.15)`

#### Scenario: Parcours sans rating
- **WHEN** la page Parcours montre un parcours sans rating, « Introuvable sur SGT »
- **THEN** sa pastille a le texte `oklch(0.68 0.01 260)` sur le fond `oklch(0.22 0.006 260)`

### Requirement: Contenu révélé
Les actions d'un import dont la lecture se termine, le détail de la ligne d'un parcours qu'on ouvre, le parcours SGT et la proposition ou les choix d'une recherche qui se termine sur une ligne ouverte, les blocs de la page Coups, les formulaires de « Modifier » d'un joueur et les cases du bloc « Distances » SHALL entrer de l'opacité 0 à 1 et de 6 px plus haut à leur place, en 250 ms (`cubic-bezier(0.2, 0.8, 0.2, 1)`), sans animer leur hauteur. Ils MUST répondre au toucher dès la première image. Ils disparaissent d'un coup.

#### Scenario: Lecture terminée
- **GIVEN** la page Importer ouverte, avec un import « LECTURE… » sans action
- **WHEN** sa lecture se termine et que la liste se recharge
- **THEN** « Vérifier » et la corbeille entrent en 250 ms sous sa ligne, et les autres imports ne rejouent aucune entrée

#### Scenario: Lecture échouée aussitôt
- **GIVEN** la page Importer ouverte, avec un import « En attente » et sa corbeille
- **WHEN** sa lecture échoue faute de budget avant la relecture suivante de la liste, puis que la liste se recharge
- **THEN** « Ouvrir l'écran de correction vide », « Relancer la lecture » et la corbeille entrent ensemble en 250 ms

#### Scenario: Lecture relancée
- **GIVEN** la page Importer ouverte, avec un import en échec
- **WHEN** l'utilisateur touche « Relancer la lecture », que l'import passe « En attente », puis que sa lecture échoue de nouveau
- **THEN** la corbeille reste en place sans entrée pendant l'attente, puis les actions de l'échec entrent en 250 ms

#### Scenario: Proposition trouvée
- **GIVEN** la page Parcours, avec la ligne ouverte de « BETHPAGE BLACK · Red » en « Recherche en cours »
- **WHEN** la recherche trouve la proposition 71,4 / 144 du tee Red
- **THEN** le parcours SGT et la proposition entrent ensemble en 250 ms

#### Scenario: Proposition confirmée
- **GIVEN** la ligne ouverte de « BETHPAGE BLACK · Red » avec sa proposition
- **WHEN** l'utilisateur la confirme
- **THEN** le détail disparaît d'un coup et la ligne passe dans « Confirmés », refermée, sans entrée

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

#### Scenario: Ligne d'un parcours ouverte
- **WHEN** l'utilisateur touche la ligne de « BETHPAGE BLACK · Red », puis la touche de nouveau
- **THEN** son détail entre d'un bloc en 250 ms, puis disparaît d'un coup

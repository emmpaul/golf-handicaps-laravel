# Spec Delta

## Purpose

Traiter les issues choisies par le mainteneur l'une après l'autre, de la lecture de l'issue à la fusion de sa pull request, sans intervention tant que la revue et la CI passent.

## ADDED Requirements

### Requirement: File des issues
`make factory` SHALL traiter les issues ouvertes qui portent l'étiquette `factory` et dont l'auteur est le compte `gh` connecté, du plus petit numéro au plus grand, une à la fois. Elle MUST relire la file après chaque fusion et finir en code 0 quand elle est vide.

#### Scenario: Ordre des numéros
- **GIVEN** les issues #95, #89 et #90 portent l'étiquette
- **WHEN** on lance `make factory`
- **THEN** elle traite #89, puis #90 une fois #89 fusionnée, puis #95

#### Scenario: Issue sans étiquette
- **WHEN** l'issue #85 est ouverte sans l'étiquette `factory`
- **THEN** aucune session ne la lit

#### Scenario: Issue d'un autre auteur
- **WHEN** l'issue #110, ouverte par un autre compte, porte l'étiquette
- **THEN** la factory l'ignore, le dit dans le terminal et traite les autres

#### Scenario: Issue étiquetée en cours de route
- **WHEN** le mainteneur étiquette #92 pendant que #90 se traite
- **THEN** #92 est traitée dans la même exécution

#### Scenario: File vide
- **WHEN** aucune issue admissible n'est ouverte
- **THEN** la commande le dit et sort en code 0, sans lancer de session

### Requirement: Départ à jour
Avant une nouvelle issue, la factory SHALL placer le checkout sur le dernier commit d'`origin/main`. L'intake lit ce code, et le pipeline s'exécute dans la version de ce commit. Un arbre modifié ou un pipeline déjà en cours MUST arrêter la factory avant tout changement du checkout.

#### Scenario: Issue après une fusion
- **GIVEN** #89 vient d'être fusionnée
- **WHEN** la factory commence #90
- **THEN** l'intake de #90 lit le dépôt avec les changements de #89

#### Scenario: Pipeline modifié par l'issue précédente
- **GIVEN** la fusion de #98 a changé le code du pipeline
- **WHEN** l'issue suivante commence, sans relancer la factory
- **THEN** elle est menée par le nouveau code

#### Scenario: Travail du mainteneur en cours
- **WHEN** un fichier du checkout est modifié au moment de commencer une issue
- **THEN** la factory s'arrête en nommant ce fichier, qui reste intact

### Requirement: Fusion automatique
La factory SHALL fusionner la pull request par rebase, sans demander d'accord, quand elle n'est pas un brouillon, que GitHub la dit prête à fusionner avec sa CI verte, et que son dernier commit est le dernier commit du pipeline. Elle MUST NOT contourner la protection de `main`, forcer un push, publier une version ni déployer.

#### Scenario: Revue et CI réussies
- **WHEN** le pipeline ouvre une pull request prête et que la CI passe
- **THEN** la pull request est fusionnée par rebase, l'issue est fermée et la factory passe à la suivante

#### Scenario: Brouillon
- **WHEN** la pull request est un brouillon parce qu'un problème bloquant reste
- **THEN** elle n'est pas fusionnée, et la factory s'arrête en donnant son adresse

#### Scenario: CI rouge
- **WHEN** un contrôle de la CI échoue
- **THEN** la pull request n'est pas fusionnée, et la factory s'arrête en nommant le contrôle

#### Scenario: Commit ajouté après la revue
- **WHEN** un commit que le pipeline n'a pas relu arrive sur la branche pendant l'attente
- **THEN** la pull request n'est pas fusionnée, et la factory s'arrête

#### Scenario: Branche en retard ou en conflit
- **WHEN** `main` a avancé pendant l'attente
- **THEN** la factory s'arrête et dit de mettre la pull request à jour et de la fusionner à la main, puis de relancer `make factory`

### Requirement: Attente de la CI
La factory SHALL attendre la CI jusqu'à 60 minutes après l'ouverture de la pull request ou la reprise, puis s'arrêter. L'absence de contrôle MUST NOT compter comme une réussite.

#### Scenario: CI pas encore commencée
- **WHEN** la pull request vient de s'ouvrir et n'a aucun contrôle
- **THEN** la factory attend

#### Scenario: CI bloquée
- **WHEN** la CI n'a pas fini après 60 minutes
- **THEN** la factory s'arrête sans fusionner et donne l'adresse de la pull request

### Requirement: Suivi des points mineurs
Juste avant la fusion, la factory SHALL créer une seule issue de suivi qui cite la pull request et reprend les objections mineures du council et les problèmes non bloquants de la revue. Cette issue MUST NOT porter l'étiquette `factory`. Sans point mineur, aucune issue n'est créée.

#### Scenario: Deux points mineurs
- **WHEN** la revue de la pull request #102 laisse deux problèmes `low`
- **THEN** une issue « Suivi de #102 : points mineurs » les liste avec leur fichier, sans étiquette, et la pull request est fusionnée

#### Scenario: Aucun point mineur
- **WHEN** ni le council ni la revue n'ont laissé de point mineur
- **THEN** la fusion se fait sans nouvelle issue

#### Scenario: Reprise avant la fusion
- **GIVEN** la factory a été interrompue après avoir créé l'issue de suivi, avant la fusion
- **WHEN** on la relance
- **THEN** la pull request est fusionnée sans seconde issue de suivi

### Requirement: Arrêt et avis
Quand le pipeline échoue, que la fusion est impossible ou que la pull request est fermée sans fusion, la factory SHALL s'arrêter en code non nul sans commencer d'autre issue. Le terminal MUST donner l'issue, la raison et la suite à faire, et un avis de bureau part si le poste le permet, comme pour une file vidée.

#### Scenario: Pipeline arrêté
- **WHEN** le pipeline de #93 s'arrête sur une question sans recommandation
- **THEN** la factory s'arrête, le message nomme #93 et la question, et #94 n'est pas commencée

#### Scenario: Pull request refusée
- **WHEN** le mainteneur ferme la pull request sans la fusionner pendant l'attente
- **THEN** la factory s'arrête et dit de retirer l'étiquette ou de rouvrir la pull request

#### Scenario: Poste sans avis de bureau
- **WHEN** aucun outil d'avis n'est installé
- **THEN** l'arrêt se passe de même, avec le message du terminal seul

### Requirement: Reprise
`make factory` SHALL reprendre la première issue de la file où elle s'est arrêtée, sans refaire une étape acceptée ni ouvrir une seconde pull request.

#### Scenario: Pipeline interrompu
- **GIVEN** la factory s'est arrêtée pendant l'apply de #90
- **WHEN** on la relance
- **THEN** le changement de #90 reprend à sa section inachevée

#### Scenario: Pull request en attente
- **GIVEN** la factory a été interrompue pendant l'attente de la CI
- **WHEN** on la relance
- **THEN** elle attend la même pull request, sans lancer de session

#### Scenario: Pull request fusionnée à la main
- **GIVEN** le mainteneur a fusionné la pull request de #90, ce qui a fermé l'issue
- **WHEN** on relance la factory
- **THEN** elle passe à l'issue suivante

### Requirement: Une seule factory et arrêt au clavier
La factory SHALL refuser de démarrer pendant qu'une autre tourne dans le même checkout. Ctrl+C MUST l'arrêter sans fusionner ; pendant une session, il laisse d'abord le pipeline restaurer les données locales.

#### Scenario: Deuxième factory
- **WHEN** une factory tourne et qu'on en lance une autre
- **THEN** la seconde échoue, et la première continue

#### Scenario: Ctrl+C pendant une session
- **WHEN** on presse Ctrl+C pendant l'apply
- **THEN** la session s'arrête, les données locales sont restaurées, puis la factory se termine

#### Scenario: Ctrl+C pendant l'attente
- **WHEN** on presse Ctrl+C pendant l'attente de la CI
- **THEN** la factory se termine, et la pull request reste ouverte

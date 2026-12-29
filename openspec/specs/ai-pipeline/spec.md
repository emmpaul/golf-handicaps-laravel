# ai-pipeline Specification

## Purpose
Mener un changement OpenSpec de l'idée à une pull request unique par une seule commande locale, avec une session d'agent neuve par étape, des verdicts vérifiables, des boucles bornées et une reprise après un arrêt.

## Requirements

### Requirement: Démarrage par une idée ou un changement
`make pipeline` SHALL accepter soit `IDEA="<texte>"`, soit `CHANGE=<nom>`, jamais les deux ni aucun. `TYPE=<type>` choisit le préfixe de la branche d'un changement existant, `feat` par défaut.

#### Scenario: Idée grossière
- **WHEN** on lance `make pipeline IDEA="retenir le joueur sur chaque téléphone"`
- **THEN** le pipeline commence par l'intake

#### Scenario: Changement existant
- **WHEN** on lance `make pipeline CHANGE=virtual-match` et que ce changement est actif
- **THEN** le pipeline saute l'intake et la proposition, et commence par le council

#### Scenario: Changement inconnu
- **WHEN** on lance `make pipeline CHANGE=inconnu`
- **THEN** la commande échoue en nommant `inconnu`, sans créer de branche ni lancer de session

#### Scenario: Aucun argument ou les deux
- **WHEN** on lance `make pipeline` seul, ou avec `IDEA` et `CHANGE` ensemble
- **THEN** la commande sort en code 2 avec l'usage, sans lancer de session

#### Scenario: Idée avec des caractères spéciaux
- **WHEN** l'idée contient des guillemets, une apostrophe et `$(date)`
- **THEN** l'intake reçoit ce texte tel quel et rien n'en est exécuté

### Requirement: Préconditions
Avant toute session, le pipeline SHALL vérifier que l'arbre git est propre, que `claude` et `gh` sont connectés, que Sail répond, que `CI` ne vaut pas `true` et qu'aucune sauvegarde de données n'attend sa restauration. Une précondition fausse MUST arrêter la commande avec le geste qui la corrige.

#### Scenario: Arbre modifié au premier lancement
- **WHEN** un fichier suivi est modifié et qu'aucune exécution de ce changement n'est à reprendre
- **THEN** la commande échoue en nommant ce fichier, et le fichier reste intact

#### Scenario: Sauvegarde en attente
- **WHEN** une sauvegarde d'une exécution interrompue existe encore
- **THEN** la commande échoue et indique `make data-restore`

### Requirement: Une seule exécution à la fois
Le pipeline SHALL refuser de démarrer pendant qu'une autre exécution tourne dans le même checkout. Le verrou d'un processus disparu, ou libéré pendant qu'on le prend, MUST NOT bloquer une nouvelle exécution. Un verrou que le disque refuse de poser MUST arrêter la commande avec un message qui le dit et en donne la cause.

#### Scenario: Deuxième lancement
- **WHEN** une exécution tourne et qu'on en lance une autre
- **THEN** la seconde échoue en nommant le changement en cours, et la première continue

#### Scenario: Processus disparu
- **GIVEN** l'exécution précédente a été tuée
- **WHEN** on relance la commande
- **THEN** elle démarre

#### Scenario: Verrou libéré au même moment
- **GIVEN** une exécution se termine
- **WHEN** une autre trouve son verrou posé, et que ce verrou est libéré avant qu'elle ne l'écarte
- **THEN** la seconde démarre et tient le verrou

#### Scenario: Disque sans liens physiques
- **WHEN** le checkout est sur un disque qui refuse les liens physiques
- **THEN** la commande échoue en disant que le verrou ne peut pas être posé, avec son chemin et l'erreur du système

#### Scenario: Disque en lecture seule
- **WHEN** le checkout est sur un disque en lecture seule, que le dossier des exécutions existe déjà ou non
- **THEN** la commande échoue en disant que le verrou ne peut pas être posé, avec son chemin et l'erreur du système

### Requirement: Checkout principal et branche de travail
Le pipeline SHALL travailler dans le checkout principal, sans worktree, sur une branche `<type>/<changement>` créée depuis `origin/main` à jour. Il MUST NOT écrire de commit sur `main`, forcer un push, ni fusionner.

#### Scenario: Branche créée
- **WHEN** l'intake retient le type `feat` et le nom `remembered-player`
- **THEN** le checkout passe sur `feat/remembered-player`, dont le parent est le dernier commit de `origin/main`, et `git worktree list` ne montre qu'un seul dossier

### Requirement: Questions d'intake
L'intake SHALL poser dans le terminal, avant toute écriture, au plus 5 questions sur les règles que l'idée laisse ouvertes et que le dépôt ne tranche pas. Après les réponses, le pipeline MUST continuer sans autre question.

#### Scenario: Idée ambiguë
- **WHEN** l'idée laisse deux règles métier ouvertes
- **THEN** le terminal pose deux questions, chacune avec une réponse recommandée, et la proposition reprend les réponses données

#### Scenario: Idée claire
- **WHEN** l'intake ne trouve aucune règle ouverte
- **THEN** la proposition s'écrit sans question

#### Scenario: Pas de terminal
- **WHEN** l'intake a des questions et que l'entrée standard n'est pas un terminal
- **THEN** la commande s'arrête en affichant les questions, sans créer de branche

### Requirement: Council à l'unanimité
Trois sessions indépendantes SHALL relire le changement, chacune sur un seul aspect : besoin et specs, architecture, exécution. Le changement est approuvé seulement si aucune des trois n'a d'objection bloquante. Une objection mineure MUST NOT bloquer.

#### Scenario: Unanimité
- **WHEN** les trois relectures ne rendent que des objections mineures
- **THEN** l'apply commence, et ces objections figurent dans la description de la pull request

#### Scenario: Une seule objection bloquante
- **WHEN** deux relectures approuvent et que la troisième rend une objection bloquante
- **THEN** le changement est refusé et part en révision

#### Scenario: Verdict illisible
- **WHEN** une relecture ne rend pas de verdict lisible malgré les nouvelles demandes
- **THEN** le pipeline s'arrête, et le changement n'est pas tenu pour approuvé

### Requirement: Révision automatique bornée
Après un refus, une session SHALL réviser le changement à partir des objections bloquantes, puis les trois relectures recommencent dans des sessions neuves. Après trois révisions sans approbation, le pipeline MUST s'arrêter et afficher les objections restantes.

#### Scenario: Approbation après révision
- **WHEN** le council refuse, puis approuve après une révision
- **THEN** la branche porte un commit distinct pour cette révision et l'apply commence

#### Scenario: Limite atteinte
- **WHEN** le council refuse encore après la troisième révision
- **THEN** le pipeline s'arrête en code non nul, sans quatrième révision ni apply

### Requirement: Une session par section de tâches
L'apply SHALL lancer une session neuve pour chaque section numérotée de `tasks.md` qui a une tâche non cochée, dans l'ordre du fichier, une à la fois. Chaque session MUST cocher les tâches faites et finir par au moins un commit, sauf s'il ne reste dans sa section que des tâches ouvertes pour une raison admise. Une section sans case à cocher n'a pas de session.

#### Scenario: Trois sections
- **WHEN** `tasks.md` a les sections 1, 2 et 3, plus « Workflow follow-up » sans case
- **THEN** l'apply lance trois sessions, dans cet ordre

#### Scenario: Section déjà faite
- **WHEN** toutes les tâches de la section 1 sont cochées
- **THEN** l'apply commence à la section 2

#### Scenario: Section sans rien à commiter
- **WHEN** il ne reste dans la section que la passe navigateur, et qu'aucun navigateur n'est disponible
- **THEN** la session est acceptée sans commit, et la tâche reste ouverte avec sa raison

### Requirement: Contrôles entre deux sections
Après chaque session qui écrit du code, le script SHALL vérifier lui-même les cases de la section, l'arbre propre, les messages de commit, l'absence d'attribution à un modèle d'IA et `make check`. La section suivante MUST NOT commencer tant qu'un contrôle échoue.

#### Scenario: Session trop optimiste
- **WHEN** la session dit avoir fini alors que `make check` échoue
- **THEN** la section n'est pas acceptée et une réparation commence

#### Scenario: Attribution à une IA
- **WHEN** un commit de la section porte `Co-Authored-By: Claude Opus <noreply@anthropic.com>`
- **THEN** la section n'est pas acceptée, et le commit est nommé

### Requirement: Réparation bornée
Quand un contrôle échoue, une session neuve SHALL recevoir le nom du contrôle et la fin de sa sortie, puis tous les contrôles recommencent. Après deux réparations sans succès, le pipeline MUST s'arrêter.

#### Scenario: Réparation réussie
- **WHEN** `make check` échoue après la section 2 et passe après une réparation
- **THEN** la section 3 commence

#### Scenario: Réparations épuisées
- **WHEN** `make check` échoue encore après la deuxième réparation
- **THEN** le pipeline s'arrête en nommant la section 2 et le journal à lire

### Requirement: Tâche laissée ouverte
Une session SHALL pouvoir laisser une tâche non cochée pour deux raisons seulement : le navigateur est indisponible sur le poste, ou la tâche demande un geste que seul le mainteneur peut faire. Toute autre tâche ouverte MUST compter comme un échec de la section.

#### Scenario: Navigateur absent
- **WHEN** aucun Chrome n'est installé et que la section contient la passe navigateur
- **THEN** cette tâche reste ouverte avec sa raison, et l'apply continue

#### Scenario: Tâche oubliée
- **WHEN** une tâche reste ouverte sans raison
- **THEN** la section n'est pas acceptée

#### Scenario: Navigateur présent
- **WHEN** Chrome répond et qu'une session laisse la passe navigateur ouverte pour cause de navigateur
- **THEN** la section n'est pas acceptée

### Requirement: Décision réservée au mainteneur
Une session qui rencontre une règle métier non tranchée, une tâche ambiguë ou un conflit avec `design.md` SHALL s'arrêter en posant sa question. Le pipeline MUST alors s'arrêter en affichant la question et la commande de reprise, sans choisir de réponse.

#### Scenario: Règle ouverte pendant l'apply
- **WHEN** la session de la section 4 demande si un ex æquo compte pour une victoire
- **THEN** le pipeline s'arrête en code non nul, affiche la question et garde les fichiers modifiés en place

### Requirement: Plan figé pendant l'apply
Une fois le council passé, aucune session d'apply, de réparation ou de correction MUST modifier la proposition, le design, les specs du changement ou le texte de `tasks.md` : seul l'état des cases change. Le script SHALL refuser une section qui le fait.

#### Scenario: Spec modifiée pendant l'apply
- **WHEN** un commit de la section 3 modifie un delta de spec du changement
- **THEN** la section n'est pas acceptée, et le fichier est nommé

#### Scenario: Tâche récrite pendant l'apply
- **WHEN** une session récrit ou retire une tâche de `tasks.md`
- **THEN** la section n'est pas acceptée, et `tasks.md` est nommé

### Requirement: Contrôle de conformité
Après la dernière section, une session en lecture seule SHALL associer chaque scénario des specs du changement et chaque tâche cochée à une preuve. Le script MUST compter comme un écart tout scénario absent du rapport. Les écarts partent en correction, trois fois au plus ; ensuite le pipeline s'arrête sans pull request.

#### Scenario: Scénario oublié par le rapport
- **WHEN** les specs ont 12 scénarios et que le rapport en cite 11
- **THEN** le douzième compte comme un écart et part en correction

#### Scenario: Scénario qui attend un navigateur
- **WHEN** la passe navigateur est restée ouverte faute de navigateur
- **THEN** un scénario qui ne se prouve que là est noté « non vérifié », sans compter comme un écart

#### Scenario: Écarts persistants
- **WHEN** un écart reste après la troisième correction
- **THEN** le pipeline s'arrête en le nommant, et aucune pull request n'est ouverte

### Requirement: Revue de code
Des sessions neuves en lecture seule SHALL relire le diff de la branche, prompts et consignes d'agent compris : bogues, sécurité, performance, valeur des tests et règles du dépôt. Un problème de gravité `critical` ou `high` est bloquant ; il est corrigé et relu, trois rondes au plus. Une correction qui trouve ses problèmes déjà réglés est acceptée sans commit. Les bloquants qui restent MUST figurer dans une pull request ouverte en brouillon.

#### Scenario: Revue sans problème bloquant
- **WHEN** la revue ne rend que des problèmes `medium` ou `low`
- **THEN** aucune correction ne se lance, et ces points figurent dans la description de la pull request

#### Scenario: Correction relue
- **WHEN** un problème `high` est corrigé dans deux fichiers
- **THEN** une session neuve relit ces deux fichiers avant la suite

#### Scenario: Problème bloquant persistant
- **WHEN** un problème bloquant reste après la troisième ronde
- **THEN** la pull request s'ouvre en brouillon et le liste

### Requirement: Couverture de la revue
La liste des fichiers à relire et les règles de chacun SHALL venir d'un outil déterministe, pas de la session. Les tests, les prompts du pipeline et les consignes Markdown de `.ai/` en font partie ; `openspec/` et le reste de la documentation n'en font pas partie. Le script MUST comparer cette liste aux fichiers déclarés relus et faire relire les manquants. Un fichier encore non relu ensuite est nommé dans la pull request, ouverte en brouillon.

#### Scenario: Fichier oublié
- **WHEN** 40 fichiers sont à relire et que les sessions en déclarent 39
- **THEN** le quarantième est relu par une session neuve

#### Scenario: Test modifié
- **WHEN** la branche modifie un test Vitest et un test Pest
- **THEN** les deux figurent dans la liste à relire

#### Scenario: Prompt ou skill modifié
- **WHEN** la branche modifie un prompt de `.sandcastle/prompts/` et un skill de `.ai/skills/`
- **THEN** les deux figurent dans la liste à relire, sans les fichiers d'`openspec/`

#### Scenario: Grande branche
- **WHEN** le diff dépasse la taille d'un lot
- **THEN** la revue se répartit entre plusieurs sessions, et chaque fichier appartient à un seul lot

#### Scenario: Liste impossible à établir
- **WHEN** l'outil échoue
- **THEN** le pipeline s'arrête avec son message, sans tenir la revue pour faite

### Requirement: Archivage dans la même branche
Quand toutes les tâches sont cochées, le pipeline SHALL archiver le changement et mettre à jour les specs principales dans un commit de la même branche, avant la pull request. Sinon, le changement MUST rester actif.

#### Scenario: Toutes les tâches cochées
- **WHEN** la revue est finie et que toutes les tâches sont cochées
- **THEN** le changement est sous `openspec/changes/archive/`, et la validation stricte de tous les changements et specs passe

#### Scenario: Une tâche ouverte
- **WHEN** la passe navigateur est restée ouverte
- **THEN** le changement reste sous `openspec/changes/`, et la pull request s'ouvre en brouillon en nommant cette tâche

### Requirement: Pull request unique
Le pipeline SHALL pousser la branche et ouvrir une seule pull request vers `main`, de la proposition à l'archivage. Elle est prête à relire seulement si toutes les tâches sont cochées et qu'aucun problème bloquant ne reste. Son texte MUST donner les preuves, les tâches ouvertes et les points mineurs, sans attribution à une IA.

#### Scenario: Changement complet
- **WHEN** une idée arrive au bout sans tâche ouverte ni problème bloquant
- **THEN** une seule pull request, prête à relire, contient la proposition, le code et l'archivage, et le terminal affiche son adresse

#### Scenario: Pull request déjà ouverte
- **GIVEN** une exécution précédente a ouvert la pull request
- **WHEN** la reprise arrive à cette étape
- **THEN** elle pousse les nouveaux commits et met à jour la même pull request

### Requirement: Arrêt et reprise
À chaque arrêt, le pipeline SHALL sortir en code non nul, afficher l'étape, la raison, le journal et `make pipeline CHANGE=<nom>`, et garder les fichiers et les commits. Cette commande MUST reprendre à la première étape inachevée, sans refaire une étape acceptée.

#### Scenario: Reprise après un blocage
- **GIVEN** le pipeline s'est arrêté dans la section 4 avec des fichiers modifiés
- **WHEN** on lance la commande de reprise
- **THEN** le council n'est pas refait, et la session de la section 4 part des fichiers déjà modifiés

#### Scenario: Plan modifié par le mainteneur
- **GIVEN** le mainteneur a changé `design.md` après un arrêt
- **WHEN** on reprend
- **THEN** le council relit le changement avant l'apply

#### Scenario: Interruption au clavier
- **WHEN** on presse Ctrl+C pendant une session
- **THEN** la session s'arrête, les données locales sont restaurées et la commande de reprise s'affiche

### Requirement: Données locales protégées
Le pipeline SHALL mettre à l'abri la base de développement et les photos avant la première session d'apply ou de correction, et les restaurer à la fin, succès, arrêt ou interruption compris. Si la restauration échoue, la sauvegarde MUST rester en place et la commande l'indique.

#### Scenario: Démonstration pendant l'apply
- **GIVEN** la base locale contient 40 rounds et leurs photos
- **WHEN** une session lance `make demo` et que le pipeline se termine
- **THEN** la base contient de nouveau ces 40 rounds et leurs photos s'affichent

#### Scenario: Arrêt sur un échec
- **WHEN** le pipeline s'arrête parce qu'une réparation a échoué
- **THEN** les données locales sont restaurées avant la fin de la commande

### Requirement: Sessions au contexte réduit
Chaque session SHALL recevoir les consignes du dépôt et son propre prompt, sans skill personnel ni serveur MCP personnel. Seules les sessions qui écrivent du code disposent des skills du dépôt et de Laravel Boost. Une session MUST NOT reprendre la conversation d'une autre.

#### Scenario: Session d'apply
- **WHEN** une session d'apply démarre
- **THEN** elle voit `AGENTS.md`, les skills du dépôt et `laravel-boost`, et aucun skill de `~/.claude/skills`

#### Scenario: Session de relecture
- **WHEN** une session du council démarre
- **THEN** elle voit `AGENTS.md`, sans aucun skill ni serveur MCP

### Requirement: Relectures en lecture seule
Une session de council, de conformité, de revue ou de rédaction de la pull request MUST NOT modifier le dépôt. Le script SHALL comparer l'état de git avant et après, et s'arrêter s'il a changé.

#### Scenario: Relecture qui écrit un fichier
- **WHEN** une session de revue modifie un fichier suivi
- **THEN** le pipeline s'arrête en nommant la session et le fichier

### Requirement: Journaux et confidentialité
Le pipeline SHALL écrire le journal de chaque session et son état sous `reports/pipeline/<changement>/`, ignoré par git. Il MUST NOT mettre dans un commit ou une pull request une capture, une sauvegarde, un secret, ni une donnée tirée de la base locale.

#### Scenario: Fin d'une exécution
- **WHEN** le pipeline se termine
- **THEN** `git status` n'affiche ni journal, ni sauvegarde, ni capture

### Requirement: Poste du mainteneur pendant la vérification du navigateur
Quand il vérifie si un navigateur est disponible, le pipeline MUST NOT arrêter Vite, supprimer `public/hot`, ni fermer un navigateur ouvert avant son lancement. Il SHALL fermer alors tout navigateur lancé par `make browser` depuis son lancement, quels qu'en soient l'auteur et le port de débogage. À la fin de l'exécution, succès, arrêt ou interruption compris, il SHALL faire de même.

#### Scenario: Vite et navigateur déjà ouverts
- **GIVEN** le mainteneur a lancé `make dev` et `make browser`
- **WHEN** il lance `make pipeline CHANGE=virtual-match` et que la première session d'apply se prépare
- **THEN** le navigateur est annoncé disponible, Vite répond toujours, `public/hot` existe et ce Chrome reste ouvert

#### Scenario: Aucun navigateur ouvert
- **GIVEN** Chrome est installé et aucun navigateur n'est ouvert sur le port de débogage
- **WHEN** le pipeline vérifie le navigateur
- **THEN** il l'annonce disponible, et le Chrome ouvert pour le savoir est fermé

#### Scenario: Navigateur laissé par une session
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session a fini sans fermer le sien
- **WHEN** le pipeline vérifie le navigateur avant la session suivante
- **THEN** ce Chrome est fermé, et la session suivante trouve la place libre

#### Scenario: Reprise après une session arrêtée
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session s'arrête sur une question en laissant le sien ouvert
- **WHEN** le pipeline s'arrête, puis qu'on lance la commande de reprise
- **THEN** ce Chrome est fermé avant la fin de la première commande, et la session reprise trouve la place libre

#### Scenario: Session interrompue pendant la passe navigateur
- **GIVEN** aucun navigateur n'était ouvert au lancement, et une session a ouvert le sien
- **WHEN** on presse Ctrl+C, puis qu'on lance la commande de reprise
- **THEN** ce Chrome est fermé avant la fin de la première commande, et la session reprise trouve la place libre

#### Scenario: Navigateur du mainteneur à la fin de l'exécution
- **GIVEN** le mainteneur a lancé `make browser` avant le pipeline
- **WHEN** l'exécution se termine, par un succès ou par un arrêt
- **THEN** ce Chrome reste ouvert

#### Scenario: Navigateur ouvert par le mainteneur pendant l'exécution
- **GIVEN** aucun navigateur n'était ouvert au lancement
- **WHEN** le mainteneur lance `make browser` pendant l'exécution
- **THEN** ce Chrome est fermé à la vérification suivante ou à la fin de l'exécution

#### Scenario: Navigateur lancé sur un autre port pendant l'exécution
- **GIVEN** aucun navigateur n'était ouvert au lancement, et `CDP_PORT=9444 make browser` a été lancé pendant l'exécution
- **WHEN** le pipeline vérifie le navigateur sur le port 9333, ou que l'exécution se termine
- **THEN** ce Chrome est fermé

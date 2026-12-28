# Spec Delta

## ADDED Requirements

### Requirement: Exécution sans mainteneur
Lancé par la factory, le pipeline SHALL appliquer la réponse recommandée à chaque question, sans rien demander, et la garder pour la pull request. Une session arrêtée sur une question est relancée avec cette réponse, trois fois au plus par étape. Le pipeline MUST s'arrêter quand la session n'a pas de recommandation. Une réponse MUST NOT permettre de modifier un plan approuvé ni de contourner une commande refusée.

#### Scenario: Questions d'intake
- **WHEN** l'intake laisse deux questions ouvertes
- **THEN** aucune ne s'affiche en attente d'une réponse, et la proposition reprend les deux réponses recommandées

#### Scenario: Question pendant l'apply
- **WHEN** la session de la section 4 demande si un ex æquo compte pour une victoire et recommande « non »
- **THEN** une session neuve de la section 4 reçoit cette réponse et part des fichiers déjà modifiés

#### Scenario: Commande refusée
- **WHEN** une session s'arrête parce qu'une commande nécessaire lui est refusée
- **THEN** le pipeline s'arrête en code non nul et affiche la commande refusée

#### Scenario: Questions à répétition
- **WHEN** la même étape pose une quatrième question
- **THEN** le pipeline s'arrête en l'affichant

#### Scenario: Reprise à la main
- **GIVEN** une exécution de la factory s'est arrêtée après une décision
- **WHEN** le mainteneur la reprend par `make pipeline CHANGE=<nom>`
- **THEN** le pipeline lui pose de nouveau ses questions, et la décision déjà prise figure encore dans la pull request

## MODIFIED Requirements

### Requirement: Démarrage par une idée ou un changement
`make pipeline` SHALL accepter une seule de ces entrées : `IDEA="<texte>"`, `CHANGE=<nom>` ou `ISSUE=<numéro>`. L'idée tirée d'une issue est son titre et son corps, sans ses commentaires ; l'issue MUST être ouverte et avoir pour auteur le compte `gh` connecté. `TYPE=<type>` choisit le préfixe de la branche d'un changement existant, `feat` par défaut.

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
- **WHEN** on lance `make pipeline` seul, ou avec deux entrées parmi `IDEA`, `CHANGE` et `ISSUE`
- **THEN** la commande sort en code 2 avec l'usage, sans lancer de session

#### Scenario: Idée avec des caractères spéciaux
- **WHEN** l'idée contient des guillemets, une apostrophe et `$(date)`
- **THEN** l'intake reçoit ce texte tel quel et rien n'en est exécuté

#### Scenario: Issue du mainteneur
- **WHEN** on lance `make pipeline ISSUE=88` et que l'issue #88 est ouverte
- **THEN** l'intake reçoit le titre et le corps de #88 tels quels, et rien n'en est exécuté

#### Scenario: Issue refusée
- **WHEN** l'issue est fermée, inconnue ou ouverte par un autre compte
- **THEN** la commande échoue en donnant la raison, sans créer de branche ni lancer de session

#### Scenario: Issue déjà commencée
- **GIVEN** une exécution de l'issue #88 a créé la branche `fix/active-tab`
- **WHEN** on relance `make pipeline ISSUE=88`
- **THEN** la commande échoue et indique `make pipeline CHANGE=active-tab`

### Requirement: Questions d'intake
L'intake SHALL poser dans le terminal, avant toute écriture, au plus 5 questions sur les règles que l'idée laisse ouvertes et que le dépôt ne tranche pas. Après les réponses, le pipeline MUST continuer sans autre question. Sous la factory, l'intake ne pose rien : « Exécution sans mainteneur » s'applique.

#### Scenario: Idée ambiguë
- **WHEN** l'idée laisse deux règles métier ouvertes
- **THEN** le terminal pose deux questions, chacune avec une réponse recommandée, et la proposition reprend les réponses données

#### Scenario: Idée claire
- **WHEN** l'intake ne trouve aucune règle ouverte
- **THEN** la proposition s'écrit sans question

#### Scenario: Pas de terminal
- **WHEN** l'intake a des questions et que l'entrée standard n'est pas un terminal
- **THEN** la commande s'arrête en affichant les questions, sans créer de branche

### Requirement: Décision réservée au mainteneur
Une session qui rencontre une règle métier non tranchée, une tâche ambiguë ou un conflit avec `design.md` SHALL s'arrêter en posant sa question, avec la réponse qu'elle recommande. Elle MUST dire qu'elle n'en a pas quand il lui manque une commande refusée, un geste du mainteneur ou un changement du plan approuvé. Lancé à la main, le pipeline MUST alors s'arrêter en affichant la question, la recommandation et la commande de reprise, sans choisir de réponse.

#### Scenario: Règle ouverte pendant l'apply
- **WHEN** la session de la section 4 demande si un ex æquo compte pour une victoire
- **THEN** le pipeline s'arrête en code non nul, affiche la question avec sa recommandation et garde les fichiers modifiés en place

### Requirement: Revue de code
Des sessions neuves en lecture seule SHALL relire le diff de la branche, prompts et consignes d'agent compris : bogues, sécurité, performance, valeur des tests et règles du dépôt. Un problème de gravité `critical` ou `high` est bloquant, comme un bogue ou une faille de gravité `medium` ; il est corrigé et relu, trois rondes au plus. Une correction qui trouve ses problèmes déjà réglés est acceptée sans commit. Les bloquants qui restent MUST figurer dans une pull request ouverte en brouillon.

#### Scenario: Revue sans problème bloquant
- **WHEN** la revue ne rend que des problèmes `low` et un test faible de gravité `medium`
- **THEN** aucune correction ne se lance, et ces points figurent dans la description de la pull request

#### Scenario: Bogue moyen
- **WHEN** la revue trouve un bogue `medium` : l'écran affiche « Enregistré » 5 s avant l'envoi
- **THEN** il part en correction et son fichier est relu

#### Scenario: Correction relue
- **WHEN** un problème `high` est corrigé dans deux fichiers
- **THEN** une session neuve relit ces deux fichiers avant la suite

#### Scenario: Problème bloquant persistant
- **WHEN** un problème bloquant reste après la troisième ronde
- **THEN** la pull request s'ouvre en brouillon et le liste

### Requirement: Pull request unique
Le pipeline SHALL pousser la branche et ouvrir une seule pull request vers `main`, de la proposition à l'archivage. Elle est prête à relire seulement si toutes les tâches sont cochées et qu'aucun problème bloquant ne reste. Son texte MUST donner les preuves, les tâches ouvertes, les points mineurs et chaque décision prise sans le mainteneur, sans attribution à une IA. Pour une exécution partie d'une issue, il MUST la fermer à la fusion.

#### Scenario: Changement complet
- **WHEN** une idée arrive au bout sans tâche ouverte ni problème bloquant
- **THEN** une seule pull request, prête à relire, contient la proposition, le code et l'archivage, et le terminal affiche son adresse

#### Scenario: Pull request déjà ouverte
- **GIVEN** une exécution précédente a ouvert la pull request
- **WHEN** la reprise arrive à cette étape
- **THEN** elle pousse les nouveaux commits et met à jour la même pull request

#### Scenario: Départ d'une issue
- **WHEN** l'exécution est partie de l'issue #88
- **THEN** le texte de la pull request contient `Closes #88`, et GitHub ferme #88 à la fusion

#### Scenario: Décisions prises sans le mainteneur
- **WHEN** deux recommandations ont été appliquées pendant l'exécution
- **THEN** la section « Décisions prises sans toi » donne les deux questions et leurs réponses

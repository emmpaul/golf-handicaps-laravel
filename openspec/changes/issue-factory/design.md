# Design : factory d'issues

## Context

Voir `proposal.md` pour le besoin. Les faits qui contraignent l'approche, vérifiés le 2026-12-28 :

- **`runPipeline`** mène un changement et rend 0 quand la pull request est publiée, brouillon compris. Son état est dans `reports/pipeline/<changement>/state.json`, avec `head`, le dernier commit fait par le pipeline.
- **Une session bloquée** rend `{ status: 'blocked', question }`, sans recommandation. L'intake en donne déjà une par question.
- **L'intake lit la branche courante** : `openIdea` appelle `fetchMain` après lui. En boucle, il lirait la branche de l'issue précédente.
- **`isBlocking`** ne retient que `critical` et `high`. `category` est un texte libre.
- **Protection de `main`** : contrôles `changes`, `static`, `test-frontend`, `test-backend`, `report` et `image`, branche à jour, conversations résolues, administrateurs compris, zéro approbation. Seule la fusion par rebase est permise, l'auto-merge de GitHub est désactivé et la branche distante s'efface à la fusion.
- **Sandcastle 0.20.0** n'exécute que les expressions `` !`commande` `` écrites dans le gabarit. Celles qui arrivent par un argument restent du texte. C'est nécessaire ici : le corps de #97 contient ce motif.
- **Les prompts se lisent sur le disque à chaque session**, alors que le code TypeScript est chargé au lancement.
- **Taille des issues** : la plus grosse de la file, #94, fait 56 Ko.

## Goals / Non-Goals

**Goals :**

- La boucle est du code testé avec de faux ports, pas une session d'agent qui orchestre.
- Rien à tenir à la main : l'état se déduit de GitHub et des `state.json` du pipeline.
- `make pipeline` garde son comportement à la main, sauf la sévérité de la revue.

**Non-Goals :**

- Un ordonnanceur : ni priorité, ni dépendances, ni parallélisme.
- Une fusion qui réécrit la branche : un commit rebasé n'est plus celui que la revue a lu.

## Decisions

### D1. Une boucle en TypeScript, un processus par issue

`make factory` lance `node .sandcastle/factory-main.ts` sur l'hôte. La boucle, dans `factory.ts`, ne connaît que des ports. Pour chaque issue, elle lance `node .sandcastle/main.ts` dans un processus enfant, terminal partagé, avec `PIPELINE_ISSUE` ou `PIPELINE_CHANGE`, et `PIPELINE_UNATTENDED=1`.

Un processus neuf charge le code d'`origin/main` à jour. Appeler `runPipeline` dans la boucle garderait l'ancien code en mémoire face à des prompts neufs après une issue qui touche `.sandcastle/`, comme #98.

`PIPELINE_UNATTENDED` n'est pas une variable de `make pipeline` : le Makefile la retire de l'environnement de cette cible.

Écartés : un skill ou une session orchestratrice, comme dans `budget` (contexte qui se remplit, décisions non testables) ; `/loop` ou une tâche planifiée (interdits à un agent par la règle « une session ne lance jamais le pipeline ») ; un service systemd (la factory a besoin du checkout, elle doit se voir et s'arrêter).

| Fichier | Rôle |
| --- | --- |
| `factory-main.ts` | Verrou, signaux, adaptateurs |
| `factory.ts` | La boucle et ses décisions, avec de faux ports dans les tests |
| `github.ts` | Issues, pull requests et fusion par `gh` |
| `command.ts` | `execute` et `read`, sortis de `host.ts` pour être partagés |

### D2. Choisir et reprendre

`gh issue list --state open --label factory --json number,title,author --limit 200`, triée par numéro. Les auteurs autres que `gh api user` sont écartés avec un message. La liste se relit à chaque tour.

Pour la première issue, la factory cherche le `state.json` qui porte son numéro et dont la branche locale existe :

| État trouvé | Suite |
| --- | --- |
| aucun | partir d'`origin/main` (D3), puis `PIPELINE_ISSUE=<n>` |
| sans pull request, ou brouillon | `PIPELINE_CHANGE=<nom>` |
| pull request ouverte, dernier commit différent de `head` | `PIPELINE_CHANGE=<nom>`, qui refait conformité et revue |
| pull request ouverte, même commit, pas un brouillon | attendre et fusionner (D4) |
| pull request fermée sans fusion | arrêt : retirer l'étiquette ou la rouvrir |
| pull request fusionnée, issue encore ouverte | arrêt : fermer l'issue ou retirer l'étiquette |

L'ordre des numéros respecte les contraintes écrites dans #85 (#89 avant #95 à #97, #94 avant #96 et #97). `gh` sait lire `blockedBy`, mais aucune issue ne s'en sert.

### D3. Partir d'`origin/main`

Pour une issue neuve : arbre propre exigé, `git fetch origin main`, puis `git switch --detach origin/main`, le tout sous le verrou du pipeline, rendu juste avant de lancer l'enfant. Un pipeline lancé à la main ne peut donc pas perdre sa branche. Rester détaché évite de toucher au `main` local, qui peut avoir des commits ou servir à un autre worktree. L'intake lit alors le bon code sans que `openIdea` change.

Le verrou reconnaît aujourd'hui un processus vivant à `.sandcastle/main.ts` dans sa ligne de commande. Il reconnaîtra aussi `factory-main.ts`. La factory a son propre verrou, `reports/factory/lock.json`, avec le même code.

### D4. Attendre et fusionner

Chaque minute, `gh pr view --json state,isDraft,headRefOid,mergeStateStatus,statusCheckRollup` :

| Constat, dans cet ordre | Suite |
| --- | --- |
| `state` vaut `MERGED` | issue suivante |
| `state` vaut `CLOSED` | arrêt |
| `isDraft` | arrêt |
| `headRefOid` différent de `head` | arrêt |
| un contrôle terminé en `FAILURE`, `CANCELLED`, `TIMED_OUT`, `ACTION_REQUIRED` ou `STARTUP_FAILURE` | arrêt, en le nommant |
| `mergeStateStatus` vaut `BEHIND` ou `DIRTY` | arrêt : mettre à jour et fusionner à la main |
| `mergeStateStatus` vaut `CLEAN` | issue de suivi (D7), puis fusion |
| tout le reste, dont `UNKNOWN`, `BLOCKED`, `UNSTABLE` et aucun contrôle | attendre, 60 minutes au plus |

`CLEAN` est le verdict de GitHub sur toute la protection. Compter soi-même les contrôles réussis serait faux : un job qui attend le précédent peut ne pas encore figurer dans la liste.

La fusion est `gh pr merge <url> --rebase --match-head-commit <head>`, jamais `--admin` ni `--auto`. GitHub refuse donc un commit arrivé entre la lecture et la fusion. Ensuite, la factory ferme l'issue si `Closes` ne l'a pas fait, sinon la file la rendrait de nouveau.

Écarté : l'auto-merge de GitHub. Il demande un réglage du dépôt, fusionne hors de la vue de la factory et n'exige pas le commit relu si un autre arrive.

### D5. Décider sans mainteneur

`blocked` devient `{ status, question, recommended }`, où `recommended` est un texte ou `null`. Les prompts `propose`, `revise`, `apply`, `repair`, `fix` et `archive` l'expliquent : `null` pour une commande refusée, un geste du mainteneur ou une réponse qui changerait le plan approuvé.

Sous la factory :

- l'intake : chaque réponse recommandée entre dans `ANSWERS`, comme si on avait pressé Entrée ;
- une session bloquée avec recommandation : le script ajoute la décision à `state.decisions` et relance la même étape, dans une session neuve qui part du travail partiel. Limite : trois par session d'écriture, réparations comprises (`LIMITS.decisions`) ;
- sans recommandation, ou à la limite : arrêt comme aujourd'hui.

Les sessions d'écriture, sauf la proposition d'origine qui a `ANSWERS`, reçoivent un argument `DECISIONS`. Il reste rempli à la reprise. La conformité et la revue le reçoivent aussi, pour ne pas compter une décision comme un écart.

Le plan reste figé : une décision prise pendant l'apply n'entre pas dans les specs, seulement dans la pull request. Réviser le plan demanderait un arbre propre et un nouveau council au milieu d'une section.

`state.json` gagne `issue`, `decisions`, `pullRequest` et `followUp`. `readState` donne une liste vide à `decisions` pour un état écrit avant ce changement.

### D6. Une revue qui bloque les bogues moyens

`category` devient une liste fermée : `bug`, `security`, `performance`, `test`, `rule`, `other`. `isBlocking` retient `critical`, `high`, et `medium` quand la catégorie est `bug` ou `security`. La règle vaut dans les deux modes : deux seuils donneraient deux sens au mot « prête ».

Écarté : bloquer tout `medium`. La gravité couvre aussi un test faible, qui userait les trois rondes et finirait en brouillon.

### D7. Pull request et issue de suivi

Le script, pas la session, ajoute à la fin du texte la section « Décisions prises sans toi », puis `Closes #<n>`. Un oubli de l'agent ne peut donc pas laisser l'issue ouverte.

L'issue de suivi reprend `minorObjections` et `review.minor`, sans les `impacts`, qui ne sont pas des problèmes. Elle est créée une fois la pull request `CLEAN`, et son adresse est gardée dans `followUp` avant la fusion : une reprise ne la crée pas deux fois. Sans étiquette `factory`, elle ne peut pas alimenter la file toute seule.

### D8. Confiance

Le dépôt est public. Trois barrières entre un inconnu et une session qui a les droits du mainteneur : l'étiquette, l'auteur et l'absence de commentaires. L'auteur est vérifié par la boucle et par `make pipeline ISSUE=`, qui lit lui-même l'issue. Le texte sort de `gh` et entre dans les arguments de Sandcastle, sans passer par un shell ni par la ligne de commande de `make`.

### D9. Signaux et avis

Ctrl+C atteint la factory et son enfant, qui sont dans le même groupe. La factory attend la fin de l'enfant, qui restaure les données, puis sort. L'avis de bureau passe par `notify-send`, et son absence ou son échec est ignoré.

### D10. ADR et consignes

L'ADR 0021 « Factory d'issues et fusion automatique » remplace en partie l'ADR 0017, qui compte sur la relecture du mainteneur. Si le numéro est pris à l'apply, prendre le suivant. `.ai/guidelines/golf-handicaps.md` dit : une session rend toujours `blocked` avec sa recommandation, seul le script de la factory l'applique ; l'étiquette `factory` approuve ce que l'issue propose, dépendances comprises ; un agent ne lance jamais `make factory`.

## Risks / Trade-offs

- **[Un bogue que ni la CI ni la revue ne voient arrive dans `main`]** → accepté par le mainteneur. La production attend `/release`, les bogues `medium` bloquent, et chaque fusion s'annule par un `git revert`.
- **[Une mauvaise recommandation est appliquée]** → listée dans la pull request. Une issue aux choix délicats ne reçoit pas l'étiquette, ou ses choix sont écrits dans son corps avant.
- **[Une décision prise pendant l'apply n'est pas dans les specs]** → visible dans la pull request, à reprendre dans un changement si la règle doit durer.
- **[Une issue modifie les prompts pendant sa propre exécution]** → si leurs arguments changent, la session suivante échoue et la factory s'arrête. Une telle issue se fait à la main.
- **[Un seul échec arrête toute la file]** → voulu : la suite peut en dépendre. L'avis de bureau raccourcit l'attente.
- **[Les bogues `medium` allongent la revue]** → trois rondes au plus, comme aujourd'hui.
- **[Le checkout est occupé longtemps]** → il l'est pendant l'attente aussi. Pour travailler à côté, un worktree.

## Migration Plan

1. Le changement s'applique à la main, après la fusion de `correct-server-answers` (#87), qui occupe le checkout.
2. Le mainteneur crée l'étiquette, puis essaie avec une seule issue avant d'étiqueter les autres.

Retour arrière : Ctrl+C, puis annuler les commits. Un `state.json` écrit par la nouvelle version reste lisible par l'ancienne, qui ignore les champs ajoutés.

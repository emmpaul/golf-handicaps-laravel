# Design : pipeline de travail IA

## Context

Voir `proposal.md` pour le besoin. Les faits qui contraignent l'approche, vérifiés le 2026-12-23 sur le poste du mainteneur :

- **Sandcastle 0.20.0** lance un agent en code par `run()`, avec la stratégie `head` (la branche courante, sans worktree) et une sortie JSON validée par un schéma.
- **Sail a besoin de Docker.** `bwrap()` de Sandcastle ne montre pas `/run`, donc pas le socket Docker. Le monter rendrait l'isolation contournable, puisqu'un conteneur peut monter n'importe quel dossier.
- **Contexte d'une session `claude -p`.** Par défaut : 135 skills et 11 serveurs MCP. Avec `--setting-sources project,local`, il reste 35 skills, mais `AGENTS.md` n'est **plus** chargé ; `--append-system-prompt-file AGENTS.md` le remet. `--strict-mcp-config` écarte les MCP du compte, `--disable-slash-commands` retire tous les skills. `~/.claude/CLAUDE.md` et l'index de mémoire restent chargés dans tous les cas.
- **`make demo` efface la base et les photos** : `DemoRoundsSeeder` et `DemoImportsSeeder` suppriment les dossiers `rounds` et `imports` du disque `photos`.
- **`browser-use` n'est pas installé.** `make browser` fonctionne dès qu'un Chrome ou un Chromium est présent (essayé avec un Chromium 159).
- **Open Code Review 1.15.0**, essayé sur une copie du dépôt : `ocr delegate preview` et `ocr delegate rule` rendent la liste des fichiers et les règles en JSON, sans clé d'API ni appel à un modèle. Par défaut, il écarte les `*.test.ts(x)`. Il reconnaît PHP. Son binaire vient d'un paquet npm par plateforme, donc `ignore-scripts=true` ne gêne pas.
- `main` n'accepte que la fusion par rebase : chaque commit de la branche y arrive tel quel.

## Goals / Non-Goals

**Goals :**

- Ce qui se vérifie par du code l'est par le script. L'agent juge et écrit, il ne décide jamais seul qu'une étape est finie.
- L'état durable est dans git et `tasks.md`. Le fichier d'état ne garde que ce que git ne dit pas.
- Toute la logique d'enchaînement se teste sans lancer d'agent.

**Non-Goals :**

- Un moteur de workflow générique ou configurable : un seul enchaînement, écrit en clair.
- Un plafond de dépense ou de durée par exécution. Les boucles sont bornées, et une session muette pendant 30 minutes échoue.

## Decisions

### D1. `noSandbox()` et mode de permission `auto`

L'agent tourne sur l'hôte, sur la stratégie `head`. `auto` laisse Claude Code juger chaque appel d'outil. Écartés : `bwrap()` sans socket (Sail inutilisable), `bwrap()` avec le socket (isolation trompeuse), `docker()` (une seconde image à tenir, avec le même problème de socket), `bypassPermissions` (aucun garde-fou sur l'hôte).

### D2. Le script tourne sur l'hôte, en TypeScript sans compilation

`make pipeline` lance `node .sandcastle/main.ts` sur l'hôte, comme `browser` et `image` : il pilote Docker, `claude` et `gh`. Node retire les types lui-même à partir de 22.18, donc ni `tsx` ni build. `IDEA`, `CHANGE` et `TYPE` passent par l'environnement, comme `REF` et `SHA` pour `image-tags`, jamais collés dans la recette. Les paquets s'installent par `sail pnpm` : `node_modules` est partagé, et le hook `commit-msg` s'en sert déjà depuis l'hôte.

Écarté : un script shell. Verdicts JSON, boucles bornées et reprise y seraient difficiles à tester.

### D3. Découpage de `.sandcastle/`

| Fichier | Rôle |
| --- | --- |
| `main.ts` | Lit l'environnement, prend le verrou, branche les adaptateurs, gère Ctrl+C |
| `pipeline.ts` | L'enchaînement et ses boucles. Ne connaît que des interfaces |
| `tasks-file.ts` | Sections, cases et empreinte du plan. Fonctions pures |
| `reports.ts` | Schémas zod des sorties, règle d'unanimité, écarts de conformité |
| `checks.ts` | Contrôles après une session |
| `state.ts` | `reports/pipeline/<changement>/state.json` et verrou |
| `agent.ts` | Seul fichier qui importe Sandcastle |
| `review-plan.ts` | Lots de la revue et couverture. Fonctions pures |
| `host.ts` | `git`, `make`, `gh` et `ocr`, par `execFile` sans shell |
| `config.ts` | Modèle, effort et profil de chaque étape, limites |
| `prompts/*.md` | Un prompt par étape |

`pipeline.ts` reçoit trois ports : `agent`, `host` et `terminal`. Les tests leur donnent des faux et couvrent les limites, l'unanimité, les arrêts et la reprise. Une règle de test vérifie que seul `agent.ts` importe Sandcastle, pour que la CI n'en dépende pas.

### D4. Deux profils de session

| Profil | Étapes | Drapeaux |
| --- | --- | --- |
| **écriture** | proposition, révision, apply, réparation, correction, archivage | `--strict-mcp-config --mcp-config .mcp.json`, skills du dépôt |
| **lecture** | intake, council, conformité, revue, texte de la PR | `--strict-mcp-config`, `--disable-slash-commands`, outils `Edit`, `Write` et `NotebookEdit` refusés |

Les deux ajoutent `--setting-sources project,local` et `--append-system-prompt-file AGENTS.md`, avec le modèle `opus`, l'effort `high` et `includeCoAuthoredBy: false`. `Bash` reste permis en lecture, parce qu'un relecteur lance `git diff` et des tests ; le script compare donc `HEAD` et `git status --porcelain` avant et après.

Les skills `openspec-*` du dépôt restent visibles du profil écriture. Les prompts ne les appellent pas : ils passent par `make openspec ARGS="instructions …"`, la source que ces skills lisent eux aussi.

### D5. Étapes, sorties et limites

| Étape | Entrée du prompt | Sortie validée | Limite |
| --- | --- | --- | --- |
| intake | idée | `name`, `type`, `summary`, `questions[0..5]` avec réponse recommandée | — |
| proposition | idée, réponses | `done` ou `blocked` avec question | — |
| council × 3 | nom du changement, aspect | `objections[]` : `severity`, `file`, `problem`, `fix` | — |
| révision | objections bloquantes | `done` / `blocked` | 3 |
| apply | texte de la section, navigateur disponible ou non, travail partiel ou non | `done` / `blocked`, `open[]` avec `task` et `reason` (`browser`, `maintainer`) | — |
| réparation | contrôle en échec, 80 dernières lignes | comme apply | 2 par section |
| conformité | nom du changement, tâches ouvertes | par scénario et par tâche : `status` (`proven`, `gap`, `unverified`), `evidence` | 3 corrections |
| revue, par lot | fichiers du lot, leurs règles, base de fusion, nom du changement | `files[]` : `path`, `status` (`reviewed`, `skipped`), `reason` ; `findings[]` : `path`, `start_line`, `end_line`, `category`, `severity`, `content` ; `impacts[]` | 3 rondes |
| archivage | nom du changement | `done` / `blocked` | 2 réparations |
| texte de la PR | plage, tâches ouvertes, points mineurs et bloquants | `title`, `body` | — |

- Une sortie mal formée est redemandée deux fois dans la même session (`maxRetries: 2`), puis le pipeline s'arrête.
- Le verdict se calcule dans `reports.ts` : approuvé si aucune objection n'est `blocking`. L'agent ne rend pas de champ « approuvé », qui pourrait contredire ses objections.
- Les trois relectures du council tournent en même temps, puisqu'elles ne modifient rien ; les lots de la revue aussi, trois à la fois. Tout le reste est séquentiel.
- Le script relève lui-même les titres `#### Scenario:` des deltas. Un titre absent du rapport de conformité est un `gap`. `unverified` n'est admis que si une tâche est restée ouverte.
- Une correction après la conformité ou la revue repasse par les contrôles de D6.

### D6. Contrôles après une session d'écriture

Du moins cher au plus cher, arrêt au premier échec :

1. arbre propre et au moins un commit depuis le début de la session, sauf s'il ne reste que des tâches ouvertes avec une raison (contrôlée au point 2) ou si une correction trouve ses problèmes déjà réglés ;
2. cases de la section cochées, sauf celles de `open[]` ; `browser` est refusé si le diagnostic de D9 passe ;
3. `proposal.md`, `design.md`, `specs/` et le texte de `tasks.md` inchangés (apply, réparation, correction) : seul l'état des cases bouge ;
4. `make commitlint`, et aucun message avec `Co-Authored-By` d'un modèle ou « Generated with » ;
5. `make check`.

Les étapes de documentation seule (proposition, révision, archivage) remplacent 2, 3 et 5 par `make openspec ARGS="validate --all --strict"`.

### D7. Reprise

`state.json` garde le type, la base, la dernière étape acceptée avec son commit, l'empreinte du plan approuvé, les objections mineures et les compteurs de boucle. L'empreinte est un SHA-256 de la proposition, du design, des specs et de `tasks.md` sans l'état des cases : cocher une tâche ne l'invalide pas, changer le plan relance le council. Les sections faites se lisent dans `tasks.md`.

À la reprise, le script revient sur la branche du changement. Un arbre modifié est admis seulement si l'état dit que l'exécution s'est arrêtée dans une session d'écriture ; le prompt annonce alors un travail partiel. Une reprise remet les compteurs à zéro : c'est une décision du mainteneur. Une exécution lancée par `IDEA` se reprend par `CHANGE=<nom>`, que chaque arrêt affiche.

### D8. Données locales

`make data-save` et `make data-restore` écrivent sous `reports/data-backup/` (`umask 077`) :

- `pg_dump` en SQL simple et une archive tar de `storage/app/photos`, écrits dans un dossier temporaire puis renommés en `pending/`. Une copie interrompue n'est donc jamais prise pour une sauvegarde.
- La restauration joue, dans **une seule transaction** `psql` avec `ON_ERROR_STOP`, `drop schema public cascade`, sa recréation et le dump. `pg_restore --clean` est écarté : il échoue si une table ajoutée depuis dépend d'une table à supprimer. Les photos se déballent à côté, puis prennent la place du dossier. `pending/` devient ensuite `restored/`, la dernière copie gardée par prudence.
- Aucune migration n'est jouée après : la base revient à l'état d'avant, et la commande rappelle `make migrate`.

Le pipeline sauvegarde avant sa première session d'apply ou de correction et restaure dans un `finally`, que Ctrl+C déclenche aussi par l'`AbortSignal` de Sandcastle. Après un `kill -9`, `pending/` bloque le lancement suivant : le mainteneur choisit de restaurer, le script ne devine pas.

### D9. Skill `verify-golf-handicaps`

La structure suit `create-verification-skill` de pstack (Launch, Doctor, Drive, Evidence, Cleanup, Helpers, `features/`), écrite pour ce dépôt dans `.ai/skills/verify-golf-handicaps/`, que Boost copie comme `release`.

- **Launch** : `make up`, `make data-save` hors pipeline, `make demo`, `make build`, `make browser`. Les assets compilés remplacent `make dev` : ce sont ceux qui partent en production, et aucun processus ne reste à surveiller.
- **Drive** : `scripts/drive.ts`, une commande par geste (`doctor`, `login`, `open`, `click`, `fill`, `select`, `snapshot`, `screenshot`, `viewport`, `media`). Elle se connecte par CDP au Chrome de `make browser`, agit sur la page ouverte, affiche l'adresse, l'arbre ARIA et les erreurs de console, puis se détache. `playwright-core` apporte les repères par rôle et nom sans télécharger de navigateur. Écartés : `browser-use` (Python et un agent de plus), un client CDP écrit à la main (attentes et repères ARIA à refaire).
- **Isolate** : un seul port 80 et une seule base, donc une seule vérification à la fois.
- **Cleanup** : `make dev-stop` arrête le Chrome par son PID, puis `make data-restore` hors pipeline.
- **Carte** : `features/README.md` et cinq fichiers, `access.md`, `rounds.md`, `scorecard-import.md`, `handicaps.md` (page Coups comprise), `courses-and-players.md`. Un test Pest compare les pages `GET` de l'application aux adresses citées.

Le script s'appelle directement par `node`, pas par une cible : ses arguments contiennent des noms accessibles avec espaces et guillemets, que `ARGS` abîmerait. Ce n'est ni un contrôle ni une étape de CI. Aucun parcours n'est versionné sous forme de test, donc la règle « aucun test navigateur ou E2E » tient.

### D10. Écriture des prompts

Les prompts se rédigent avec la méthode `writing-for-agents`, sans qu'aucune session ne charge ce skill :

- un prompt décrit une étape, avec des étapes numérotées dont chacune finit sur un critère vérifiable et exhaustif ;
- il nomme les fichiers à lire et ne recopie ni `AGENTS.md` ni la sortie d'une commande ;
- il ne parle pas des étapes suivantes, pour ne pas pousser l'agent à finir trop vite ;
- il dit quoi faire plutôt que quoi éviter, sauf pour les garde-fous ;
- il se termine par la balise de sortie et son schéma, plus la voie `blocked` pour une décision du mainteneur.

Un test vérifie que chaque `{{ARGUMENT}}` d'un prompt est fourni par l'étape, et l'inverse, et que la balise attendue y figure.

### D11. Une seule pull request par exécution

L'ADR 0003 prévoit deux pull requests, le code puis l'archivage. L'ADR 0017 remplace cette règle pour les changements menés par le pipeline : proposition, code et archivage partent ensemble, et les specs principales changent dans la même fusion que le code. Les changements faits à la main gardent deux pull requests. L'ADR 0017 remplace aussi `browser-use` dans l'ADR 0005.

### D12. Revue avec Open Code Review en mode délégation

`ocr` fait la partie qui ne doit pas dépendre d'un modèle, les sessions Claude font la lecture :

1. le script lance `ocr delegate preview --format json --from origin/main`, puis `ocr delegate rule` sur les fichiers retenus ;
2. `review-plan.ts` groupe les fichiers par règle, en lots de 15 fichiers et 800 lignes modifiées au plus. Un fichier plus gros forme son propre lot ;
3. chaque lot part dans une session neuve du profil lecture, qui lit le diff depuis la base de fusion donnée par `preview` ;
4. le script vérifie la couverture. Un fichier absent ou `skipped` repart une fois dans un nouveau lot, puis compte comme non relu ;
5. `critical` et `high` sont bloquants. `medium`, `low` et `impacts` (ce qui change pour un utilisateur ou un appelant) vont dans la pull request.

Les rondes 2 et 3 relisent seulement les fichiers que la correction a touchés, avec les problèmes à vérifier.

`.opencodereview/rule.json`, versionné, ajoute ce qu'`ocr` écarte par défaut : les tests (`tests/**/*.php`, `**/*.test.{ts,tsx}`) et le Markdown qui dirige un agent (`.ai/**/*.md`, `.sandcastle/prompts/*.md`). Il écarte `openspec/**`, déjà couvert par le council et la conformité. Le reste de la documentation n'est pas relu ici ; `AGENTS.md` est généré depuis `.ai/`, qui l'est. Il ne porte aucune règle de style : les règles du dépôt arrivent par `AGENTS.md`. Les règles intégrées parlent de `file_read` et `code_search`, les outils du mode natif ; le prompt les traduit en lecture de fichier et recherche.

`host.ts` pose `OCR_NO_UPDATE=1` : sans cela, le lanceur peut chercher une version plus récente que celle verrouillée. La télémétrie est éteinte par défaut et le reste.

Écartés : le **mode natif**, plus complet (il place et revérifie lui-même ses commentaires), mais qui demande une clé d'API facturée à part alors que le pipeline tourne sur l'abonnement ; le **skill** `open-code-review-delegate`, parce que les prompts sont écrits pour ce projet ; une **session unique** sur tout le diff, qui remplit son contexte et saute des fichiers sur une grande branche.

## Risks / Trade-offs

- **[L'agent a les droits de l'utilisateur sur l'hôte]** → mode `auto`, aucun MCP personnel, contrôles git après chaque session, pull request relue par le mainteneur. Le risque restant est accepté.
- **[Le mode `auto` refuse une commande nécessaire]** → la session rend `blocked` avec la commande. Les refus se lisent dans le journal.
- **[Une objection ou une revue erronée use les boucles]** → limites fixes, et seules les objections bloquantes comptent.
- **[Une correction de la revue casse un scénario déjà prouvé]** → `make check` repasse, et la revue relit le diff avec les specs. La conformité n'est pas refaite, par économie.
- **[Le checkout est occupé pendant l'exécution]** → voulu par le mainteneur. Le verrou bloque une seconde exécution, pas une édition à la main, qui ferait échouer le contrôle d'arbre propre.
- **[`make check` complet après chaque section est lent]** → accepté : une section rouge ne contamine pas la suivante.
- **[Sandcastle est en 0.x]** → version exacte, et un seul fichier l'importe.
- **[Un problème traverse deux lots]** → chaque session peut lire tout le dépôt, et la conformité a déjà relu le changement en entier.
- **[Les numéros de ligne viennent du modèle en mode délégation]** → la correction part du texte du problème, et le script refuse un chemin hors de la liste.
- **[Les drapeaux de `claude` changent]** → la tâche 6.2 les vérifie sur de vraies sessions.
- **[Archiver avant la relecture]** → si la relecture change une spec, le mainteneur corrige la spec principale dans la même pull request.

## Migration Plan

1. Le changement s'applique à la main et fusionne par sa propre pull request.
2. Le premier essai réel part de `origin/main` après cette fusion, parce que le pipeline crée ses branches de là : `make pipeline CHANGE=revealed-content-and-press-feedback`.
3. L'archivage de `ai-pipeline` suit cet essai.

Retour arrière : annuler les commits. `reports/pipeline/` et `reports/data-backup/` s'effacent à la main, après `make data-restore` si une sauvegarde attend.

# Tasks

## 1. Préalables et outillage

- [x] 1.1 Relire proposal, design et les quatre deltas. Dans `ROADMAP.md`, ajouter une section « Outillage » avec l'entrée 27 `ai-pipeline` (en cours, sans dépendance, une phrase de résumé). Vérifier que 25 et 26 restent réservés à `virtual-match` et `revealed-content-and-press-feedback`.
- [x] 1.2 Vérifier l'hôte : `node -v` donne 22.18 ou plus, `claude --version` et `gh auth status` répondent, et `make browser` affiche `BU_CDP_URL`. Si Chrome manque, demander au mainteneur de l'installer (`sudo zypper install chromium`). Finir par `make dev-stop`.
- [x] 1.3 Ajouter en `devDependencies`, versions exactes, `@ai-hero/sandcastle` 0.20.0, `@alibaba-group/open-code-review` 1.15.0, `zod` 4.6.7 et `playwright-core` 1.66.1 par `vendor/bin/sail pnpm add -D -E`. Si pnpm refuse une version trop récente, attendre son délai plutôt que le contourner. `node -e "import('@ai-hero/sandcastle').then(() => console.log('ok'))"` affiche `ok` sur l'hôte, et `OCR_NO_UPDATE=1 node_modules/.bin/ocr --version` y donne 1.15.0.
- [x] 1.4 Étendre l'outillage à `.sandcastle/**/*.ts` et `.ai/skills/**/*.ts` : `include` de `tsconfig.json` avec `allowImportingTsExtensions`, et à `.sandcastle` seul `test.include` de `vite.config.ts` et `path` de `.jscpd.json`. Ajouter `.sandcastle` à `.dockerignore` et le scope `pipeline` à `commitlint.config.js`. Preuve : une erreur de type, un test rouge et un bloc dupliqué posés à la main dans `.sandcastle` font échouer `make lint`, `make test-frontend` et `make duplicates` ; les retirer.
- [x] 1.5 Écrire `.opencodereview/rule.json` (design D12) et ajouter `.opencodereview` à `.dockerignore`. Sur une plage passée qui modifie des tests Pest et Vitest, `ocr delegate preview` liste les deux et aucun fichier d'`openspec/`.
- [x] 1.6 `CHANGELOG.md`, `### Added` : les quatre dépendances de développement et leur usage.

## 2. Données locales (design D8)

- [x] 2.1 Écrire `make data-save` et `make data-restore`, avec leur description `##`. Les ajouter à la liste de `tests/Feature/MakefileHelpTest.php`, d'abord rouge. `make test-backend FILES=tests/Feature/MakefileHelpTest.php` passe.
- [x] 2.2 Prouver l'aller-retour sur le poste. D'abord copier à part, hors de `reports/data-backup/`, un dump et les photos, et noter le nombre de lignes par table et `sha256sum` des photos. Puis `make data-save`, `make demo`, création d'une table liée à `rounds`, `make data-restore`. Les nombres et les empreintes sont identiques et la table ajoutée a disparu.
- [x] 2.3 Prouver les refus : un deuxième `make data-save` échoue sans toucher au premier ; `make data-restore` sans sauvegarde échoue ; un dump rendu invalide laisse la base et `pending/` intacts. `git status` ne montre rien de `reports/`.
- [x] 2.4 `CHANGELOG.md`, `### Added` : les deux cibles.

## 3. Vérification dans le navigateur (design D9)

- [x] 3.1 Écrire `.ai/skills/verify-golf-handicaps/scripts/drive.ts` avec les commandes du design. Vérifier à la main : `doctor` réussit, puis nomme le navigateur après `make dev-stop` ; `login` ouvre l'accueil et `grep` ne trouve pas le code d'accès dans la sortie ; `click` sur un nom absent sort en code non nul ; se détacher laisse Chrome ouvert.
- [x] 3.2 RED : `tests/Feature/VerificationMapTest.php` compare les pages `GET` de l'application (hors `api/`, photos et repli) aux adresses citées dans `features/`. Il échoue en les nommant toutes. Mutation nommée : retirer `/strokes` de la carte.
- [x] 3.3 GREEN : écrire `features/README.md` et les cinq fichiers du design, chacun avec « Sub-features », « How to get to it (user POV) », « Driving it » et « Gotchas », à partir des repères réels relevés par `snapshot`. La lecture d'une carte par l'IA demande une clé : le noter dans « Gotchas ». Le test de 3.2 passe.
- [x] 3.4 Écrire `SKILL.md` (nom, description, Launch, Doctor, Drive, Evidence, Cleanup, Helpers), sans commande non essayée. L'ajouter à `boost.json` et lancer `vendor/bin/sail artisan boost:update` : `.claude/skills/verify-golf-handicaps/SKILL.md` existe.
- [x] 3.5 Prouver le skill de bout en bout : une session neuve, qui ne reçoit que lui, prouve la page d'un round de démonstration, à 390 px. Après le nettoyage, les captures sont dans `reports/captures/ai-pipeline/`, Chrome est arrêté et les données locales sont revenues. Corriger ce qui échoue et recommencer.
- [x] 3.6 Remplacer `browser-use` par ce skill dans `.ai/guidelines/golf-handicaps.md` (avec la règle : un changement qui ajoute ou modifie une page met à jour la carte) et dans `openspec/config.yaml`, puis régénérer `AGENTS.md`. `grep -rn "browser-use" AGENTS.md .ai openspec/config.yaml` ne trouve rien. `CHANGELOG.md`, `### Added` : le skill.

## 4. Lecture du plan et des verdicts (design D3, D5, D7)

- [x] 4.1 RED puis GREEN : `tasks-file.test.ts` et `tasks-file.ts`. Cas : trois sections et un « Workflow follow-up » sans case donnent trois sections ; une case sur plusieurs lignes garde son texte ; `- [ x]` et `- [X]` sont faits, `- [-]` ne l'est pas ; cocher une case ne change pas l'empreinte du plan, changer un mot la change. Mutation nommée : l'empreinte calculée sur le fichier brut.
- [x] 4.2 RED puis GREEN : `reports.test.ts` et `reports.ts`. Cas : trois listes d'objections mineures approuvent ; une seule bloquante sur trois refuse ; 11 scénarios rapportés sur 12 donnent un écart qui nomme le douzième ; `unverified` sans tâche ouverte est un écart ; six questions d'intake sont refusées. Mutation nommée : la majorité au lieu de l'unanimité.
- [x] 4.3 RED puis GREEN : `review-plan.test.ts` et `review-plan.ts`. Cas : 40 fichiers de deux règles donnent des lots d'une seule règle, de 15 fichiers et 800 lignes au plus, et chaque fichier dans un seul lot ; un fichier de 1 200 lignes est seul ; 39 fichiers déclarés sur 40 nomment le quarantième ; un `skipped` compte comme non relu ; un problème sur un fichier hors liste est refusé ; `high` bloque, `medium` non. Mutation nommée : `skipped` tenu pour relu.
- [x] 4.4 RED puis GREEN : `state.test.ts` et `state.ts`. Cas : écriture puis relecture ; verrou d'un PID vivant refusé en nommant le changement ; verrou d'un PID mort repris. Mutation nommée : le verrou accepté sans vérifier le PID.

## 5. Enchaînement (design D3, D5, D6, D7)

- [x] 5.1 RED puis GREEN : `checks.test.ts` et `checks.ts`, un cas par contrôle de D6 avec un faux `host`, dont l'ordre et l'arrêt au premier échec, l'attribution `Co-Authored-By: Claude Opus <noreply@anthropic.com>`, une spec modifiée, une tâche ouverte sans raison, et la raison `browser` alors que le navigateur répond.
- [x] 5.2 RED puis GREEN : `pipeline.test.ts` et `pipeline.ts`, de l'entrée au council, avec de faux ports. Cas : `IDEA` et `CHANGE` ensemble ou absents ; changement inconnu ; arbre modifié ; sauvegarde en attente ; questions sans terminal ; `CHANGE` saute l'intake ; approbation après une révision ; arrêt après trois révisions, sans quatrième ; relecteur qui modifie un fichier. Mutation nommée : `<=` au lieu de `<` sur la limite de révisions.
- [x] 5.3 RED puis GREEN : l'apply. Cas : une session par section, dans l'ordre ; section déjà cochée sautée ; section suivante bloquée tant qu'un contrôle échoue ; arrêt après deux réparations ; question d'une session qui arrête tout ; sauvegarde avant la première session et restauration après un succès, un échec et une interruption. Mutation nommée : la restauration hors du `finally`.
- [x] 5.4 RED puis GREEN : la fin. Cas : arrêt sans pull request après trois corrections de conformité ; brouillon avec la liste après trois rondes de revue ; seconde ronde limitée aux fichiers corrigés ; fichier manquant relu une fois, puis nommé dans un brouillon ; arrêt si `ocr` échoue ; archivage seulement si tout est coché ; pull request prête, ou en brouillon pour une tâche ouverte ; pull request existante mise à jour. Mutation nommée : l'archivage malgré une tâche ouverte.
- [x] 5.5 RED puis GREEN : la reprise. Cas : council non refait si l'empreinte est la même, refait si le plan a changé ; apply repris à la première section non cochée ; arbre modifié admis après un arrêt en écriture seulement ; chaque arrêt affiche étape, raison, journal et commande de reprise.

## 6. Agents, hôte et commande (design D1, D2, D4)

- [x] 6.1 Écrire `config.ts`, `agent.ts` (deux profils, délai de silence de 30 minutes, journal par session sous `reports/pipeline/<changement>/`), `host.ts` et `main.ts`. Un test échoue si un autre fichier qu'`agent.ts` importe Sandcastle.
- [x] 6.2 Vérifier les profils sur de vraies sessions courtes. Écriture : `AGENTS.md`, les skills du dépôt et `laravel-boost` sont visibles, aucun skill de `~/.claude/skills`. Lecture : `AGENTS.md` visible, zéro skill, zéro MCP, `Edit` et `Write` absents. Trois sessions de lecture en même temps finissent avec un arbre inchangé. Noter les résultats dans le compte rendu.
- [x] 6.3 Ajouter la cible `pipeline` au Makefile et à `MakefileHelpTest.php`. Vérifier : sans argument ou avec les deux, code 2 et usage ; une version de Node trop ancienne et `CI=true` refusées avec un message ; une idée avec guillemets, apostrophe et `$(date)` arrive intacte à l'intake ; Ctrl+C pendant une session l'arrête et affiche la reprise.
- [x] 6.4 `CHANGELOG.md`, `### Added` : `make pipeline`.

## 7. Prompts (design D10)

- [x] 7.1 RED : `prompts.test.ts` vérifie, pour chaque étape de D5, que le prompt existe, que ses `{{ARGUMENTS}}` sont exactement ceux que l'étape fournit et que sa balise de sortie y figure. Il échoue.
- [x] 7.2 Écrire `intake.md`, `propose.md`, `council-needs.md`, `council-architecture.md`, `council-execution.md` et `revise.md` selon D10. Essayer `council-*` sur `virtual-match` : trois verdicts lisibles, et chaque objection cite un fichier réel. Resserrer un prompt dont les objections sont vagues.
- [x] 7.3 Écrire `apply.md`, `repair.md`, `conformity.md`, `review.md`, `fix.md`, `archive.md` et `pull-request.md` selon D10. Essayer `conformity`, `review` et `pull-request` sur la branche de ce changement : le rapport cite tous les scénarios des quatre deltas, et la revue couvre tous les fichiers de `ocr delegate preview`. Le test de 7.1 passe.
- [x] 7.4 Relire chaque prompt phrase par phrase : retirer ce que l'agent ferait déjà sans elle, ce qui répète `AGENTS.md` et toute mention d'une étape suivante. Aucun prompt ne cite un skill personnel.

## 8. Règles et décisions du dépôt (design D11)

- [x] 8.1 Écrire `docs/adr/0017-pipeline-de-travail-ia.md` (Sandcastle sans isolation, session par section, une seule pull request, skill de vérification, Open Code Review en délégation) et sa ligne dans `docs/adr/README.md`. Noter « Remplacée en partie par 0017 » dans les ADR 0003 et 0005 et dans l'index.
- [x] 8.2 Mettre à jour la phrase « Chaque changement donne deux pull requests » de `ROADMAP.md`, la section « Outillage » d'`ARCHITECTURE.md` et `.ai/guidelines/golf-handicaps.md` (commande, une seule pull request pour le pipeline, règle du journal des changements), puis régénérer `AGENTS.md`. `make test-backend FILES=tests/Feature/AgentGuidelinesTest.php` passe. `CHANGELOG.md`, `### Changed` : la règle.

## 9. Vérification

- [x] 9.1 `make format`, puis `make check` et `make openspec ARGS="validate --all --strict"` au vert. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.
- [x] 9.2 Relire chaque scénario des quatre deltas et noter, dans le compte rendu, le test ou l'essai qui le prouve, et ceux que seul le premier essai réel prouvera.

## Workflow follow-up

- Après la fusion, premier essai réel depuis `main` : `make pipeline CHANGE=revealed-content-and-press-feedback`. Vérifier une session par section, les données locales revenues, une seule pull request et le changement archivé dedans. Corriger dans un nouveau changement ce qui échoue.
- Archiver `ai-pipeline` après cet essai, dans une pull request séparée, et mettre à jour l'entrée 27 de `ROADMAP.md`.

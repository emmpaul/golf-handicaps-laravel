# Tasks

Chaque section finit par `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les tests visés se lancent par `make test-backend FILES=<chemin>`. Aucune tâche n'agit sur le serveur de production.

## 1. Retirer la commande, son domaine et ses tests (design D1, D2, D3, D5)

- [ ] 1.1 Avant tout retrait, garder la liste des tests dans un fichier temporaire hors du dépôt : `vendor/bin/sail php vendor/bin/pest --list-tests`. Preuve : le fichier nomme des tests de `LegacyImport` et de `RoundComparePageTest`.
- [ ] 1.2 Dans `tests/Feature/Rounds/RoundComparePageTest.php`, donner à `domainTablesSnapshot()` les dix tables de D2 en littéral et retirer l'import de `TargetTables`. Preuves : `make test-backend FILES=tests/Feature/Rounds/RoundComparePageTest.php` passe ; la mutation déjà nommée dans l'en-tête du fichier, une ligne écrite dans une table pendant la visite de la page, fait rougir le test qui compare les tables, puis se retire.
- [ ] 1.3 Supprimer `app/Domain/LegacyImport`, `app/Console/Commands/ImportSqliteCommand.php`, `tests/Feature/LegacyImport`, `tests/Unit/LegacyImport`, `tests/Support/LegacySqlite` et `tests/fixtures/legacy-sqlite`. Retirer de `tests/Pest.php` `importSqlite()`, `nonEmptyTargetTables()` et l'import de `Artisan`. Retirer de `tests/Arch/ArchitectureTest.php` les règles « only the import command uses the legacy import domain » et « the legacy import neither logs nor depends on http », avec leurs commentaires. Preuve : `git grep -n -i -E 'LegacyImport|LegacySqlite|import-sqlite|importSqlite|nonEmptyTargetTables' -- app tests config database routes resources` ne rend rien.
- [ ] 1.4 Refaire la liste de 1.1 et la comparer à la première. Preuve : les seuls tests disparus sont ceux de `tests/Feature/LegacyImport`, ceux de `tests/Unit/LegacyImport` et les deux règles d'architecture de 1.3 ; aucun test n'est nouveau.
- [ ] 1.5 Lancer `make demo` et compter les joueurs et les rounds. Lancer ensuite `vendor/bin/sail artisan golf:import-sqlite /tmp/app.db --force --no-interaction`, recompter, puis `vendor/bin/sail artisan list golf`. Preuves, à citer dans le compte rendu : la commande est inconnue et sort avec un code différent de 0 ; les deux comptes n'ont pas changé ; la liste ne parle ni d'import, ni de SQLite, ni de Next.
- [ ] 1.6 Mettre à jour l'ADR 0014 (statut), `docs/adr/README.md`, `ARCHITECTURE.md` (la section « Import de la base Next » et la ligne « Statuts de la recherche ») et `GLOSSARY.md` selon D5. Ajouter à `CHANGELOG.md`, sous `## [Unreleased]`, `### Removed` : « `golf:import-sqlite` and its code: the one-time import of the Next.js base is done. » Preuve : `grep -n -i -E 'import-sqlite|LegacyImport|Import SQLite' ARCHITECTURE.md GLOSSARY.md` ne rend rien, et les autres modifications sont dans le diff.
- [ ] 1.7 `make format`, puis `make check` au vert. Commiter sous `refactor: remove the sqlite import of the next application`. Preuve : `git status` est vide.

## 2. Remplacer la procédure de bascule (design D4, D5)

- [ ] 2.1 Dans `docs/deployment.md`, remplacer toute la section « Bascule depuis Next », de son titre à « Fermer toutes les sessions » exclu, par « Volume de l'application Next » selon D4. Preuve : `grep -n -E 'import-sqlite|Bascule depuis Next|Phase parallèle|Déménagement' docs/deployment.md` ne rend rien.
- [ ] 2.2 Lancer les commandes écrites en 2.1, sauf `scp` et Dokploy, sur un volume Docker jetable dont le nom contient `golf-data`, avec une base inventée en WAL et deux fichiers à la place des photos. `COPY` pointe vers un dossier temporaire, et une copie locale remplace `scp`. Changer ensuite un octet d'un fichier copié et relancer la vérification. Retirer le volume et relancer l'étape 1. Preuves, à citer dans le compte rendu : `integrity_check ok` ; le même nombre de fichiers des deux côtés ; chaque empreinte à `OK` ; le fichier changé nommé en échec ; aucune ligne à l'étape 1 une fois le volume retiré ; aucun dossier ni volume d'essai à la fin.
- [ ] 2.3 Écrire dans la section de 2.1 ce que 2.2 a essayé, où et quand, et ce qui ne l'a pas été, comme le font les autres sections de la page. Preuve : le texte ne cite que des commandes lancées en 2.2.
- [ ] 2.4 Mettre à jour `docs/PORT_TO_LARAVEL.md` et la ligne « Procédures » d'`ARCHITECTURE.md` selon D5. Ajouter à `CHANGELOG.md`, sous `## [Unreleased]`, `### Removed` : « Cutover procedure of `docs/deployment.md`, replaced by a short section that keeps a copy of the Next.js base and photos off the server before its volume is deleted. » Preuve : `git grep -n -E 'import-sqlite|Bascule depuis Next' -- '*.md' ':!openspec' ':!docs/archive'` ne rend que l'ADR 0014 et `CHANGELOG.md`.
- [ ] 2.5 `make format`, puis `make check` au vert. Commiter sous `docs: replace the cutover procedure by the copy of the next volume`. Preuve : `git status` est vide.

## 3. Vérification

- [ ] 3.1 Passe navigateur courte avec le skill `verify-golf-handicaps`, du lancement au nettoyage, sur le jeu de démonstration : l'accueil, un round, `/courses`, `/imports` et `/rounds/compare` s'ouvrent sans erreur dans la console. La carte `features/` ne change pas : aucune page ne change. Preuve : le compte rendu nomme chaque page vue et ses captures.
- [ ] 3.2 Relire chaque scénario du delta `deployment` et chaque point de « What Changes », et nommer la commande, le test ou le passage de la documentation qui le prouve. Preuve : la liste est dans le compte rendu.
- [ ] 3.3 `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the import removal`. Preuve : `git status` est vide.

## Workflow follow-up

- Mainteneur, avant la fusion : suivre « Volume de l'application Next » de `docs/deployment.md`. Si le volume `golf-data` existe encore, garder d'abord une copie de la base et des photos hors du serveur.
- Archiver le changement : `openspec/specs/legacy-import/` disparaît, `openspec/specs/deployment/spec.md` perd une exigence et en gagne deux.
- Fermer l'issue GitHub 81 par la pull request.

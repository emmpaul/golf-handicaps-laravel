# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les chemins sans racine sont sous `resources/js/`. Les tests visés se lancent par `make test-frontend FILES=<chemin>`. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test.

## 1. Le nom d'un nouveau joueur reste hors ligne (design D1, D4)

- [x] 1.1 Écrire l'adaptateur `tests/writes.ts` selon D4. RED : dans `components/round-editor/round-editor.test.tsx`, taper « Julien » sur la ligne 1, toucher « Créer », jouer `start()` puis `lose()`, et attendre le champ avec « Julien », « Créer » actif et aucune alerte sous le champ. Même attente après `interrupt()`, et après `refuseByToast('Ce joueur existe déjà', { props: { players: PLAYERS } })`. Mutation : toute fin sans erreur de champ lue comme une réussite. Preuve : ces trois tests échouent parce que le champ a disparu, et eux seuls.
- [x] 1.2 RED : écrire `lib/single-write.test.ts` sur `writeCallbacks`, une issue attendue par fin du tableau du design : `accepted` avec sa page et son flash `duplicate`, `left` quand l'adresse passe de `/rounds/new` à `/rounds`, `refused` avec `{ name: 'Ce joueur existe déjà' }`, `refused` avec `{}` pour un toast `error`, `unanswered` pour `lose()` et pour `interrupt()`. Ajouter : les mêmes rappels servent deux envois, le premier refusé, le second perdu, qui finit `unanswered` ; un `onSuccess` après `onFinish` ne rend pas de seconde issue. Mutations : l'issue non remise à zéro par `onStart` ; le toast non lu ; `left` confondu avec `accepted`. Preuve : le fichier échoue parce que le module n'existe pas.
- [x] 1.3 GREEN : écrire `writeCallbacks` dans `lib/single-write.ts`, puis faire rendre une `Promise<WriteOutcome>` à `createPlayer` et adapter `CreatePlayer`, `LinePlayer` et `NewPlayerForm` selon D3. Preuve : les tests de 1.1 et 1.2 passent.
- [x] 1.4 Remplacer par l'adaptateur les rappels rejoués à la main dans `round-editor.test.tsx`, sans changer une assertion. Preuves : le fichier passe ; `grep -nE 'on(Start|Flash|Success|Error|Finish)\?\.' resources/js/components/round-editor/round-editor.test.tsx` ne rend rien.
- [x] 1.5 `CHANGELOG.md`, sous `## [Unreleased]`, `### Fixed` : « Round editor: the name of a new player stays in its field when « Créer » gets no answer, offline for example. » Preuve : la ligne est dans le diff.
- [x] 1.6 `make format`, puis `make check` au vert. Commiter sous `fix(ui): keep the name of a new player when nothing is sent`. Preuve : `git status` est vide.

## 2. Une écriture à la fois dans l'éditeur (design D2, D3, D5)

- [x] 2.1 RED : dans `lib/single-write.test.ts`, `useSingleWrite` par `renderHook` : `writing` vaut l'écriture après `start()`, `null` après chaque fin sauf `left`, où il reste. Mutation : `writing` remis à `null` après `left`.
- [x] 2.2 RED : dans `round-editor.test.tsx`, les six scénarios de « Une écriture à la fois dans l'éditeur », sur la carte de référence, dont une ligne garde son joueur quand on choisit « Nouveau joueur… » : la carte reste donc enregistrable. Entrée se joue par `userEvent.type(champ, '{Enter}')`. Mutations : « Créer » désactivé par sa seule attente ; « Enregistrer quand même » oublié ; « Enregistrement du round… » affiché pendant une création. Preuve de 2.1 et 2.2 : ces tests échouent, les autres passent.
- [x] 2.3 GREEN : écrire `useSingleWrite`, l'employer dans `RoundEditor` pour l'enregistrement et la création, et passer `busy` à `LinePlayers` et `EditorSaveBar` selon D3. Retirer `saving`, `left` et le `pending` de `NewPlayerForm`. Preuves : les tests de 2.1 et 2.2 passent ; `editor-save-bar.test.tsx`, `tests/pages/rounds-editor-pages.test.tsx` et `tests/pages/import-show.test.tsx` passent sans modification, sauvegarde automatique comprise.
- [x] 2.4 Écrire `docs/adr/0018-une-ecriture-inertia-a-la-fois.md` au gabarit de `docs/adr/README.md`, et sa ligne dans cet index. `ARCHITECTURE.md`, « Frontend » : une ligne sur `lib/single-write.ts`, ses quatre issues et la règle « toute écriture par visite Inertia y passe ». `DESIGN.md`, « Éditeur (`round-editor/*`) » : une écriture à la fois, l'attente au seul endroit qui envoie. `CHANGELOG.md`, `### Changed` : « Round editor: one write at a time. While the round is saved or a player created, « Enregistrer », « Enregistrer quand même » and every « Créer » wait for the answer; the cells and fields stay editable. » Preuve : `grep -n 'single-write' ARCHITECTURE.md docs/adr/0018-*.md` rend une ligne au moins par fichier.
- [x] 2.5 `make format`, puis `make check` au vert. Commiter sous `fix(ui): allow one write at a time in the round editor`. Preuve : `git status` est vide.

## 3. Une écriture à la fois sur la page Joueurs (design D3)

- [x] 3.1 RED : dans `tests/pages/players.test.tsx`, les quatre scénarios de « Une écriture à la fois sur la page Joueurs », joués par l'adaptateur. Ajouter le cas du formulaire refermé : renommage de Manu parti, « Fermer » touché, puis la réponse, et tous les boutons d'envoi redeviennent actifs. Mutations : un bouton désactivé par le seul `processing` de son formulaire ; l'attente affichée sous tous les formulaires ; l'attente tenue par un formulaire démonté. Preuve : ces tests échouent, les autres passent.
- [x] 3.2 GREEN : `useSingleWrite` dans `PlayersIndex`, branché sur `InlineForm` et `AliasPill` selon D3. Preuve : le fichier entier passe.
- [x] 3.3 Remplacer par l'adaptateur les rappels rejoués à la main dans `players.test.tsx`, sans changer une assertion. Preuve : `grep -nE 'on(Start|Error|Finish)\?\.' resources/js/tests/pages/players.test.tsx` ne rend rien, et le fichier passe.
- [x] 3.4 `DESIGN.md`, `players/inline-form` : pendant un envoi, tous les boutons d'envoi de la page sont désactivés, et l'attente ne s'affiche que sous le formulaire envoyé. `CHANGELOG.md`, `### Changed` : « Players page: one write at a time. While a player or an alias is sent, every send button of the page waits for the answer; the fields, « Modifier » and « Fermer » stay active. » Preuve : les deux lignes sont dans le diff.
- [x] 3.5 `make format`, puis `make check` au vert. Commiter sous `fix(ui): allow one write at a time on the players page`. Preuve : `git status` est vide.

## 4. Une relance ou une suppression à la fois (design D3)

- [x] 4.1 RED : dans `tests/pages/import-index.test.tsx`, les scénarios de « Une relance ou une suppression à la fois ». La feuille se referme par Échap, faute de voile à toucher dans jsdom. Pour la photo, prouver que « Photo de la carte » est actif pendant la relance ; son envoi par `fetch` a déjà ses tests. Inverser l'assertion qui attend « Relancer la lecture » actif sur l'autre import, dans « reads a failed import again ». Mutations : l'état d'attente gardé par ligne ; les liens des autres imports désactivés aussi ; la feuille fermée sans réponse. Preuve : ces tests échouent, les autres passent.
- [x] 4.2 GREEN : `useSingleWrite` dans `ImportList`, passé à `ImportLine` et `DeleteImport` selon D3. Retirer `retrying` et `deleting`. Preuve : le fichier entier passe, poll compris.
- [x] 4.3 Remplacer par l'adaptateur les rappels rejoués à la main dans `import-index.test.tsx`. Preuve : `grep -nE 'on(Start|Finish)\?\.' resources/js/tests/pages/import-index.test.tsx` ne rend rien, et le fichier passe.
- [x] 4.4 `DESIGN.md`, près de la section « EN ATTENTE D'ENVOI » de l'écran Importer : une relance ou une suppression à la fois, et les actions qui restent actives. Corriger la docblock d'`ActionLink`. `CHANGELOG.md`, `### Changed` : « Import page: one relaunch or deletion at a time. « Relancer la lecture » and « Supprimer » of every import wait for the answer; the links of the other imports and the sending of photos stay active. » Preuve : les lignes sont dans le diff.
- [x] 4.5 `make format`, puis `make check` au vert. Commiter sous `fix(ui): allow one relaunch or deletion of an import at a time`. Preuve : `git status` est vide.

## 5. Parcours et suppression d'un round par le même module (design D3)

- [x] 5.1 Remplacer par l'adaptateur les rappels rejoués à la main dans `tests/pages/courses.test.tsx` (`holdWrites`, `answer`, `refuseSlope` et les appels directs) et `components/rounds/delete-round.test.tsx`, sans changer une assertion ni le code de production. Preuves : les deux fichiers passent sur l'ancien code ; `grep -rnE 'on(Start|Flash|Success|Error|Finish)\?\.' resources/js --include='*.test.tsx'` ne rend rien.
- [x] 5.2 RED : dans `delete-round.test.tsx`, « Suppression du round… » et « Supprimer » désactivé restent après `accept({ url: '/rounds' })`, et « Supprimer » redevient actif après `lose()`, feuille ouverte. Mutation : l'attente coupée par toute fin. Preuve : le premier test échoue.
- [x] 5.3 GREEN : `DeleteRound`, `CoursesIndex`, `useCourseWrites`, `CourseAction` et `ManualRatingForm` passent par `useSingleWrite` selon D3. Preuves : 5.2 et `courses.test.tsx` passent sans autre modification ; `grep -rnE 'on(Flash|Success|Error|Finish):' resources/js/components resources/js/pages --include='*.tsx' --exclude='*.test.tsx'` ne rend rien.
- [x] 5.4 `DESIGN.md`, « Parcours » : corriger la phrase « Une écriture à la fois » si un nom de module cité a changé. Pas de ligne au `CHANGELOG.md` : aucun effet visible. Preuve : le compte rendu cite la phrase relue.
- [x] 5.5 `make format`, puis `make check` au vert. Commiter sous `refactor(ui): send every write through one module`. Preuve : `git status` est vide.

## 6. Vérification

- [ ] 6.1 Passe navigateur avec le skill `verify-golf-handicaps`, à 390 px. `drive` ne sait ni couper le réseau ni retarder une réponse : écrire un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser`. Le service worker relaie les écritures : le contourner par `Network.setBypassServiceWorker` (CDP) pour que la coupure et le retard s'appliquent. À voir :
    - `/rounds/new`, réseau coupé, « Julien » puis « Créer » : « Hors ligne : rien n'a été envoyé. », le champ garde « Julien », « Créer » est actif ; réseau rétabli, « Créer » associe Julien à la ligne 1 ;
    - modification du round du 17 octobre 2026, réponse retardée : pendant « Enregistrer », « Créer » est désactivé ; pendant « Créer », « Enregistrer » l'est ;
    - `/players`, réponse retardée : pendant l'ajout d'un joueur, « Renommer », « Ajouter l’alias » et les croix sont désactivés, « Modifier » actif ;
    - `/import`, réponse retardée : suppression de l'import en échec, feuille refermée par le voile, « Supprimer » désactivé sur les autres imports, « Vérifier » actif sur l'import à vérifier.

  Ne pas relancer une lecture : sans clé d'API le bouton n'existe pas, et avec une clé l'appel est facturé. Les tests de la section 4 la couvrent, et le compte rendu le dit. Preuves : captures pendant et après dans `reports/captures/single-write-outcome/`, relues, et la console de chaque étape.
- [ ] 6.2 Carte du skill, sous `.ai/skills/verify-golf-handicaps/features/` : dans `rounds.md`, `courses-and-players.md` et `scorecard-import.md`, une ligne de « Gotchas » sur les boutons désactivés pendant un envoi, telle que vue en 6.1 ; dans `access.md`, comment couper le réseau par un script. Preuve : chaque ligne décrit un état capturé en 6.1.
- [ ] 6.3 Relire chaque scénario des cinq deltas et nommer, dans le compte rendu, le test ou la capture qui le prouve. `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: add the single write to the verification map`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert.
- La pull request ferme l'issue GitHub 70.

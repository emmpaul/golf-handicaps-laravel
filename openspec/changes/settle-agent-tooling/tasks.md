# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

- Un test visé se lance par `make test-frontend FILES=<chemin>`. Chaque mutation nommée s'écrit en commentaire au-dessus de son test, s'essaie, puis se retire.
- Les lignes de `CHANGELOG.md` vont à la fin de `### Changed` ou de `### Fixed`, sous `## [Unreleased]`, en anglais.

## 1. Port pris par un autre programme (design D1 à D3)

- [x] 1.1 RED : dans `.ai/skills/verify-golf-handicaps/scripts/drive.test.ts`, deux cas de `drive snapshot`. Attendu dans les deux : code 1, la sortie d'erreur contient « Un autre programme tient le port » et « choisir un autre CDP_PORT », sans « Aucun navigateur n'écoute » ni `browser-stop`. Preuve : les deux échouent parce que la sortie dit « Aucun navigateur n'écoute ».
    - Le faux serveur répond 404 à toute requête. Mutation : une réponse en erreur prise pour une absence.
    - Le faux serveur coupe chaque connexion. Mutation : tout échec de `fetch` pris pour une absence.
- [x] 1.2 GREEN : `connect()` dans `drive.ts` selon design D1. Preuve : 1.1 et les deux tests existants du fichier passent.
- [x] 1.3 `Makefile`, selon design D2. Preuve : `git diff -- Makefile` ne touche que ces deux recettes, et 1.4.
    - `browser`, avant de lancer Chrome : si l'adresse ne répond pas et que `chrome.pid` désigne un Chrome vivant, sortir en erreur avec le message de D2, sans rien lancer ni toucher à `chrome.pid`.
    - `browser`, à la fin : fermer le Chrome d'un lancement raté.
    - `browser-stop` : attendre la fin du Chrome, 5 s au plus, puis `kill -KILL` s'il vit encore, avant de supprimer `chrome.pid`.
- [x] 1.4 Vérifier à la main, seulement si `reports/browser/chrome.pid` n'existe pas ; sinon la place est prise, s'arrêter et le dire. Lancer en tâche de fond un faux serveur jetable qui répond 404 : `node -e "require('node:http').createServer((q, r) => r.writeHead(404).end()).listen(9444, '127.0.0.1')"`. Preuves, à citer dans le compte rendu, puis arrêter le faux serveur :
    - `CDP_PORT=9444 make browser` échoue après 15 s, `reports/browser/chrome.pid` n'existe plus et `pgrep -f '[r]emote-debugging-port=9444'` ne trouve aucun Chrome ;
    - `CDP_PORT=9444 node .ai/skills/verify-golf-handicaps/scripts/drive.ts doctor` sort en 1 et marque « navigateur » ✗ avec « Un autre programme tient le port » ;
    - `CDP_PORT=9445 make browser` affiche `BU_CDP_URL=http://127.0.0.1:9445` ;
    - ce Chrome ouvert, `make browser` échoue aussitôt en nommant son PID et `make browser-stop` ; `chrome.pid` n'a pas changé et `http://127.0.0.1:9445/json/version` répond toujours ;
    - `make browser-stop` le ferme : `pgrep -f '[r]emote-debugging-port=9445'` ne trouve plus rien ;
    - Chrome figé : `CDP_PORT=9445 make browser`, puis `kill -STOP "$(cat reports/browser/chrome.pid)"`. `CDP_PORT=9445 make browser` et `make browser` échouent avec le même message, `make browser-stop` le ferme en 6 s au plus, et `CDP_PORT=9445 make browser` répond de nouveau. Finir par `make browser-stop`.
- [x] 1.5 `SKILL.md` : remplacer la phrase du paragraphe d'ouverture par le texte de design D3. Preuves : `git diff` du fichier ne montre que ce paragraphe ; `grep -c "avec « Aucun navigateur n'écoute »" .ai/skills/verify-golf-handicaps/SKILL.md` renvoie 2, l'ouverture et « Cleanup ».
- [x] 1.6 `CHANGELOG.md`. `### Fixed` : « `verify-golf-handicaps` driver: a port held by a program that is not a browser gets its own message, which says to choose another `CDP_PORT`; `drive doctor` reports it too. », « `make browser`: a launch that fails after 15 s closes the Chrome it started, which kept the profile and made the next launch on another port fail. », « `make browser`: refuses to start while its Chrome is already running on another port or no longer answers, and names its PID, instead of losing track of it. » et « `make browser-stop`: waits for Chrome to exit and forces it after 5 s, so a frozen one is closed too. » `### Changed` : « `verify-golf-handicaps`: a session stops when a browser it did not start refuses to be driven, or that `make browser` reports as already running, instead of closing it. » Preuve : les cinq lignes sont dans le diff.
- [x] 1.7 `make format`, puis `make check` au vert. Commiter sous `fix: tell a port held by another program from a missing browser`. Preuve : `git status` est vide.

## 2. Verrou et navigateur du mainteneur (design D4)

- [ ] 2.1 Dans `.sandcastle/state.test.ts`, rendre aussi `writeFileSync` et `mkdirSync` remplaçables dans `vi.mock('node:fs')`, puis ajouter deux cas où l'un, puis l'autre, lève une fois une erreur de code et de message `EROFS`. Attendu : `acquireLock` échoue avec « Le verrou <chemin de lock.json> ne peut pas être posé : EROFS », et le dossier reste vide. Preuves : le cas de `mkdirSync` échoue sur l'erreur brute ; celui de `writeFileSync` passe déjà, et échoue avec sa mutation.
    - `writeFileSync`. Mutation : l'écriture du brouillon sortie du `try`.
    - `mkdirSync`. Mutation : la création du dossier laissée dans `acquireLock`.
- [ ] 2.2 GREEN : `.sandcastle/state.ts` selon design D4. Preuve : `make test-frontend FILES=.sandcastle/state.test.ts` passe, et les tests existants n'ont pas changé.
- [ ] 2.3 Docblock de `createBrowserProbe` dans `.sandcastle/browser.ts` : dire que tout Chrome lancé par `make browser` depuis la création est fermé, même lancé par le mainteneur ou sur un autre port, et que seul celui dont le PID est lu à la création reste ouvert. Le code ne change pas. Preuves : `git diff` du fichier ne montre que ce commentaire ; `make test-frontend FILES=.sandcastle/browser.test.ts` passe, dont « ferme le Chrome qu'une session a laissé », qui prouve le scénario « Navigateur ouvert par le mainteneur pendant l'exécution » : la sonde ne lit qu'un PID, ni son auteur ni son port. Avec le `chrome.pid` inchangé de 1.4, il prouve aussi « Navigateur lancé sur un autre port pendant l'exécution ».
- [ ] 2.4 `CHANGELOG.md`, `### Fixed` : « Pipeline and factory: on a read-only disk, the message about the lock also shows when the folder of the runs does not exist yet. » Preuve : la ligne est dans le diff.
- [ ] 2.5 `make format`, puis `make check` au vert. Commiter sous `fix(pipeline): explain a lock folder that cannot be created`. Preuve : `git status` est vide.

## 3. Vérification

- [ ] 3.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage : `drive login`, `drive open /rounds`, puis toucher « Handicaps » dans la barre d'onglets. Preuves : chaque commande sort en 0, la console est sans erreur, et `drive doctor` dit « Aucun navigateur n'écoute » après le nettoyage. Aucune page ne change : la carte du skill reste telle quelle.
- [ ] 3.2 Relire chaque scénario ajouté par les trois deltas et nommer sa preuve dans le compte rendu, avec l'état des huit points de l'issue #127 (design, « Context »). Pour « Port tenu sans réponse », le cas muet se vérifie à la main : `node -e "require('node:net').createServer(() => {}).listen(9444, '127.0.0.1')"` en tâche de fond, puis `CDP_PORT=9444 node .ai/skills/verify-golf-handicaps/scripts/drive.ts snapshot`, qui sort en 1 après 10 s avec « Un autre programme tient le port » ; arrêter ensuite le faux serveur. Preuves : `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état.
- [ ] 3.3 Commiter les cases cochées sous `docs(openspec): tick the verification of the settled agent tooling`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : les deltas rejoignent `ai-pipeline`, `browser-verification` et `local-development-environment`.
- La pull request ferme l'issue #127.

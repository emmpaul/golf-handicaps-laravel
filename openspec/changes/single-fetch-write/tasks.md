# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les chemins sans racine sont sous `resources/js/`. Les tests visés se lancent par `make test-frontend FILES=<chemin>`, avec le chemin depuis la racine du dépôt. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test ; quand un test part, sa mutation quitte ce commentaire. Une mutation s'essaie puis se retire avant la suivante.

## 1. Le module, et la photo gardée qui fait oublier les pages préchargées (design D1, D2, D3, D6)

- [ ] 1.1 RED : dans `lib/photo-sync.test.tsx`, ajouter `flushAll` au faux routeur, puis le scénario « Photo gardée partie depuis l'accueil ». À l'adresse `/`, une photo en file et une réponse 201 : `flushAll` est appelé une fois et `reload` jamais. Second cas, réponse 500 : `flushAll` n'est pas appelé. Mutation : l'oubli fait sur `/import` seulement. Preuve : le premier cas échoue avec zéro appel, le reste du fichier passe.
- [ ] 1.2 RED : écrire `lib/fetch-write.test.ts`, avec `fetch` remplacé par `vi.stubGlobal`, le témoin `XSRF-TOKEN=tok%3Den` et un espion sur `router.flushAll`.
    - En-têtes : un texte part en `PUT` avec `Accept: application/json`, `Content-Type: application/json`, `X-Requested-With: XMLHttpRequest` et `X-XSRF-TOKEN: tok=en` ; un `FormData` part sans `Content-Type` ; sans témoin, `X-XSRF-TOKEN` est absent.
    - Issues : 200, 201 et 204 → `accepted` ; 401 → `login`, une seule requête ; 409 → `refused` avec son statut et `{ error: 'Cette carte est déjà enregistrée' }` ; 413 au corps HTML → `refused` et `reply` à `null` ; 422 → `refused` ; 500, 503 et erreur réseau → `failed`.
    - 419 : un `GET` de l'adresse courante, puis un renvoi avec le témoin posé entre-temps, `fresh%3Dtoken` lu `fresh=token`, et le corps relu ; `keepalive` est le même aux deux envois. Un second 419 → `failed` après trois requêtes. Un `GET` en erreur réseau → `failed` après deux requêtes. Un renvoi qui reçoit un 409 → `refused`.
    - Oubli : un appel après un succès, un seul aussi après un 419 renouvelé, aucun pour les autres issues.
    - Délai : avec `timeoutMs: 60_000`, la requête est interrompue à 60 000 ms, pas à 59 999, et l'issue est `failed`.

  Mutations : pas de `GET` avant le renvoi ; le témoin lu une seule fois ; un renvoi sans limite ; le corps lu une seule fois ; l'oubli fait avant la lecture du statut ; 401 traité comme un 419. Preuve : le fichier échoue parce que le module n'existe pas.
- [ ] 1.3 GREEN : écrire `lib/fetch-write.ts` selon D1, D2 et D3. Preuves : 1.2 passe, et chacune de ses six mutations fait rougir un test au moins.
- [ ] 1.4 GREEN : faire passer `send()` de `lib/photo-queue.ts` par `fetchWrite` selon D4. Retirer `renewTokenThenSend`, `within`, `headers` et `xsrfToken` ; `refusal` reçoit le JSON déjà lu. Mettre à jour la docblock du fichier. Ajouter `flushAll` au faux routeur de `components/import/pending-photos.test.tsx`. Preuves : 1.1 passe ; `lib/photo-queue.test.ts` et `tests/pages/import-index.test.tsx` passent sans modification.
- [ ] 1.5 Dans `lib/photo-queue.test.ts`, retirer les deux tests du 419 et l'assertion des en-têtes, que 1.2 couvre (D5). Le test des 60 s reste. Preuves : le compte rendu nomme, pour chaque retrait, le test de `fetch-write.test.ts` vu rouge sous la même mutation ; le fichier passe.
- [ ] 1.6 Écrire `docs/adr/0020-un-module-pour-les-ecritures-par-fetch.md` au gabarit de `docs/adr/README.md`, avec les alternatives de D1 et D2, et sa ligne dans cet index. `ARCHITECTURE.md`, « Frontend » : une ligne « Écritures par `fetch` (ADR 0020) » sur le module, ses quatre issues, le 419 et l'oubli ; la ligne « File des photos » dit que l'envoi passe par lui. `CHANGELOG.md`, sous `## [Unreleased]` :
    - `### Fixed` : « Import page: a photo kept on the device and sent from another page now shows up; the prefetched pages are forgotten as after any other write. »
    - `### Changed` : « Writes sent with `fetch`: one module holds the security token, its renewal, the reading of the answer and the forgetting of the prefetched pages. »

  Preuve : `grep -l 'fetch-write' ARCHITECTURE.md docs/adr/0020-*.md` rend les deux fichiers, et les deux lignes du changelog sont dans le diff.
- [ ] 1.7 `make format`, puis `make check` au vert. Commiter sous `fix(ui): forget the prefetched pages after a kept photo is sent`. Preuve : `git status` est vide.

## 2. La sauvegarde automatique par le même module (design D3, D4, D5)

- [ ] 2.1 RED : dans `components/round-editor/autosave.test.ts`, remplacer `fetch` par `vi.stubGlobal` dans `setup()`, retiré dans `afterEach`, sans changer une assertion. Garder pour l'instant l'option `fetch` à côté. Puis ajouter le scénario « Correction envoyée en quittant l'écran » : Manu à 6 au trou 1, `dispose()` après 500 ms, réponse 204, `router.flushAll` appelé une fois. Mutation : l'oubli fait par `settle()` après la sortie sur `stopped`. Preuve : ce test échoue avec zéro appel, les autres passent.
- [ ] 2.2 RED : dans le même fichier, les scénarios de `specs/scorecard-import/spec.md`, sur les mêmes scores.
    - 419, `GET`, 204 : les états sont « Enregistrement… » puis « Enregistré », le renvoi porte 6, et une modification suivante, 5, part à son tour.
    - `dispose()` puis 419 : le renvoi part et porte 6 ; un second 419 n'est suivi d'aucun envoi en 20 s, et aucun état ne suit « Enregistrement… ».
    - 419 deux fois, écran ouvert : « Modifications non enregistrées », rien à 4 999 ms, un envoi à 5 000 ms, puis « Enregistré » après un 204.
    - 419 puis `GET` en erreur réseau : même message, même essai à 5 000 ms.
    - Modification à 5 pendant le `GET`, écran ouvert : le renvoi porte 5 et aucun autre envoi ne suit. Même modification suivie de `dispose()` : l'envoi immédiat porte 5, accepté avant la réponse du `GET`, et le renvoi porte 5 aussi.
    - 419 puis 409 au renvoi : « Cette carte est déjà enregistrée », et plus aucun envoi.
    - 401 : aucun `GET`. Compléter le test existant des 401, 404 et 422, qui compte déjà une seule requête.

  Mutations : un premier 419 rendu `failed` sans renvoi ; `settle()` qui ne sort plus sur `stopped` ; le corps du renvoi figé au premier envoi ; un second 419 rendu `refused`. Preuve : ces tests échouent sur le code actuel, sauf le cas du 401.
- [ ] 2.3 GREEN : faire passer `autosave.ts` par `fetchWrite` selon D4, avec `body` qui lit `latest` et retient le texte envoyé. Retirer l'option `fetch`, la fonction `xsrfToken` et l'appel à `router.flushAll`. La docblock de `createCorrectionAutosave` dit ce que fait un 419. Preuves :
    - 2.1 et 2.2 passent, et chacune des mutations nommées fait rougir un test au moins ;
    - `tests/pages/import-show.test.tsx`, `tests/pages/rounds-editor-pages.test.tsx` et `components/round-editor/round-editor.test.tsx` passent sans modification ;
    - `grep -rlE '\bfetch\(|XSRF-TOKEN=' resources/js --include='*.ts' --include='*.tsx' --exclude='*.test.ts' --exclude='*.test.tsx'` ne rend que `resources/js/lib/fetch-write.ts`.
- [ ] 2.4 Dans `autosave.test.ts`, retirer du bloc « autosave and the prefetch cache » les cas du 204, des refus et de l'erreur réseau, que `fetch-write.test.ts` couvre (D5) ; le test de 2.1 y reste. Preuve : le compte rendu nomme le test du module qui remplace chaque cas ; le fichier passe.
- [ ] 2.5 `ARCHITECTURE.md`, ligne « Correction » de « Import des cartes » : l'envoi passe par `lib/fetch-write.ts`, un 419 renouvelle le jeton et renvoie la dernière carte une fois, un second 419 se traite comme une panne. `CHANGELOG.md`, `### Fixed` :
    - « Correction of an import: a cell corrected just before leaving the screen is no longer overwritten when the import is opened again. »
    - « Correction of an import: when the security token has expired, the automatic save renews it and sends the correction again instead of stopping for good. »

  Preuve : les trois lignes sont dans le diff.
- [ ] 2.6 `make format`, puis `make check` au vert. Commiter sous `fix(ui): renew an expired token before sending a correction again`. Preuve : `git status` est vide.

## 3. Vérification

- [ ] 3.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, à 390 px, sur le jeu de démonstration. `drive` ne sait ni répondre à la place du serveur ni enchaîner deux gestes en moins d'une seconde : écrire un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser`, service worker contourné comme le dit `features/access.md`. Chrome envoie `Sec-Fetch-Site`, donc le serveur ne rend jamais de 419 ici (design, Context) : `page.route` le rend à sa place. À voir :
    - correction en quittant : ouvrir l'import « À VÉRIFIER » par « Vérifier », corriger une case, revenir par « Importer » en moins d'une seconde, attendre la réponse 204, rouvrir dans les 30 s : la case garde la correction ; en corriger une autre, attendre « Enregistré », recharger : les deux y sont ;
    - jeton périmé : témoin `XSRF-TOKEN` remplacé par `perime`, premier `PUT` répondu 419. Le script relève `PUT`, `GET`, `PUT`, le second avec un témoin neuf, et l'indicateur finit sur « Enregistré » sans montrer d'échec ;
    - deux 419 de suite : « Modifications non enregistrées », puis un nouvel essai environ 5 s plus tard et « Enregistré » ;
    - photo gardée : à l'accueil, une photo ajoutée par le script au magasin `photos` de la base `golf-offline`, `POST /imports` répondu 201 par `page.route`, puis l'événement `online`. « 1 photo envoyée. » s'affiche, et toucher « Importer » dans les 30 s envoie un nouveau `GET /import`.

  Ne pas envoyer de vraie photo : avec une clé d'API, sa lecture est facturée. Le nouvel import n'apparaît donc pas dans la liste, et le compte rendu le dit. Preuves : captures dans `reports/captures/single-fetch-write/`, relues, la liste des requêtes et la console de chaque étape. L'erreur de console de chaque 419 est attendue.
- [ ] 3.2 Carte du skill, `.ai/skills/verify-golf-handicaps/features/scorecard-import.md`, « Gotchas » : une correction faite juste avant de quitter l'écran est envoyée quand même, et un 419 se simule par `page.route`, tel que vu en 3.1. Preuve : chaque ligne décrit un état capturé en 3.1.
- [ ] 3.3 Relire chaque scénario des deux deltas et nommer, dans le compte rendu, le test ou la capture qui le prouve. `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: add the renewed correction to the verification map`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert.
- La pull request ferme l'issue GitHub 79.

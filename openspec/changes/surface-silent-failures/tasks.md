# Tasks

Les chemins sans racine sont sous `resources/js/`. Un test visé se lance par `make test-frontend FILES=<chemin depuis la racine du dépôt>`. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test, s'essaie, puis se retire avant la suivante. Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, `### Fixed`, en anglais. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

Panne du stockage dans un test : `vi.spyOn(IDBObjectStore.prototype, 'delete')` ou `vi.spyOn(IDBIndex.prototype, 'getAll')` qui lève `new DOMException('Disk failure', 'UnknownError')`, une seule fois par `mockImplementationOnce` quand la suite doit réussir.

## 1. La file rend toujours ce qui est parti (design D1, D2, D3)

- [ ] 1.1 RED : dans `lib/photo-queue.test.ts`, deux photos mises en file avec la même clé (`crypto.randomUUID` rend `K1` deux fois). Attendu : la seconde mise en file rejette avec une erreur nommée `ConstraintError`. Mutation : `transaction.onerror` qui rejette avec `transaction.error`. Preuve : le test échoue parce que le rejet vaut `null`.
- [ ] 1.2 GREEN : retirer `transaction.onerror` de `transact()`. Preuve : 1.1 passe, le reste du fichier aussi.
- [ ] 1.3 RED : dans `lib/photo-queue.test.ts`, remplacer le `rejects.toThrow('Disk failure')` du test « forgets the photo being sent when the device fails to delete it after the send » par l'issue `sent: 1`, `sentKeys: [K1]`, `stopped: false` ; ses assertions sur `sendingKey` restent. Ajouter :
    - deux photos, premier effacement raté, deux réponses 201 : deux requêtes `fetch`, `sentKeys: [K1, K2]`, `list()` rend `K1` seule ; un second `flush()` avec une réponse 200 renvoie `K1` et vide la file ;
    - première photo refusée par un 413 et pas effacée, seconde reçue : `rejected` porte `K1` et « La photo dépasse 20 Mo », `sentKeys: [K2]`, `K1` reste ;
    - deux photos, la lecture de la file échoue après le premier envoi : `sentKeys: [K1]`, `stopped: true`, `K2` reste.

  Mutations : la clé pas retenue pendant le passage (borner le faux `fetch` à deux réponses, pour que le test échoue au lieu de tourner sans fin) ; le passage arrêté au premier effacement raté ; l'erreur de lecture pas attrapée. Preuve : ces tests échouent sur le code actuel.
- [ ] 1.4 GREEN : corriger `drain()` selon D2, avec la docblock du fichier. Preuves : 1.3 passe, et chaque mutation fait rougir un test au moins.
- [ ] 1.5 Dans `lib/photo-sync.test.tsx`, avant de toucher à `settled`, écrire deux tests qui passent déjà : une photo choisie pendant qu'un `sendPendingPhotos()` du même onglet attend sa réponse, et que ce passage envoie aussi. Reçue (201), son sort est `sent` ; refusée (422), il est `rejected`. Mutations, à essayer après 1.7 : `kept` rendu quand la clé n'est dans aucune issue ; `state.refusals` pas lu. Preuve : les deux tests passent sur le code actuel.
- [ ] 1.6 RED : les scénarios de la spec.
    - `lib/photo-sync.test.tsx`, à l'adresse `/import`, effacement raté et réponse 201 : le sort est `sent`, « Lecture en file d'attente. Tu peux envoyer la photo suivante. » s'affiche, `reload` est appelé une fois avec `['imports', 'pendingImports']`, `K1` reste. Lecture de la file en échec après la mise en file : le sort est `kept`, `fetch` n'est pas appelé.
    - `tests/pages/import-index.test.tsx`, effacement raté et réponse 201 : le message de réussite s'affiche, « Photo gardée sur le téléphone… » non, les tuiles sont actives, et la section « En attente d'envoi » montre la photo avec « Retirer » actif.

  Mutation : le sort lu par une relecture de la file. Preuve : noter lesquels sont rouges avant 1.7 ; ceux que 1.4 a déjà rendus verts sont vus rouges en remettant l'ancien `drain()`.
- [ ] 1.7 GREEN : `uploadPhoto()` selon D3, sans `settled` ni `list()`, avec sa docblock. Preuves : 1.5 et 1.6 passent, chaque mutation fait rougir un test au moins, et `grep -n "settled" resources/js/lib/photo-sync.ts` ne rend rien.
- [ ] 1.8 Documentation : `ARCHITECTURE.md`, ligne « File des photos » (effacement raté, lecture ratée) ; `DESIGN.md`, « Messages de l'écran Importer » (photo reçue mais pas effacée) ; `CHANGELOG.md`, deux lignes, sur la photo reçue que le téléphone n'efface pas et sur la cause gardée d'une erreur de la base locale. Preuve : les quatre lignes sont dans le diff.
- [ ] 1.9 `make format`, puis `make check` au vert. Commiter sous `fix(ui): announce a photo the server took when the phone keeps its copy`. Preuve : `git status` est vide.

## 2. Lecture et retrait ratés sur l'écran Importer (design D4)

- [ ] 2.1 RED : dans `components/import/pending-photos.test.tsx` :
    - lecture ratée à l'ouverture : une alerte « Photos en attente illisibles sur ce téléphone. Recharge la page. », pas de section ;
    - photos de 21:04 et 21:06 affichées, puis une mise en file dont la relecture échoue : l'alerte s'affiche et les deux heures restent ;
    - seconde lecture ratée après `toast.dismiss()` : aucune nouvelle alerte ; écran démonté puis remonté : l'alerte revient ;
    - « Retirer » raté : « Photo non retirée. Réessaie. », la photo reste avec « Retirer » actif ; second toucher réussi : la photo part.

  Mutations : le `catch` de la lecture retiré ; la liste vidée sur une erreur ; le message montré à chaque lecture ratée ; le `catch` de « Retirer » retiré. Preuve : ces tests échouent sur le code actuel.
- [ ] 2.2 GREEN : les deux messages et l'export de `showError` dans `lib/photo-sync.ts`, puis `pending-photos.tsx` selon D4. Preuves : 2.1 passe, et chaque mutation fait rougir un test au moins.
- [ ] 2.3 Dans `tests/pages/import-index.test.tsx`, lecture ratée à l'ouverture avec un import « Prêt à vérifier » : l'alerte s'affiche, le champ « Photo de la carte » et « Vérifier » sont actifs. Preuve : le test passe, et devient rouge si le `catch` de la lecture part.
- [ ] 2.4 Documentation : `DESIGN.md`, « Messages de l'écran Importer », les deux textes ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [ ] 2.5 `make format`, puis `make check` au vert. Commiter sous `fix(ui): say when the waiting photos cannot be read or removed`. Preuve : `git status` est vide.

## 3. Onglet fermé pendant un envoi (design D5)

- [ ] 3.1 RED : dans `lib/photo-queue.test.ts`, étendre `fakeLocks()` d'une fonction qui libère le verrou de son détenteur, comme un onglet qui se ferme. Deux modules chargés, `fetch` du premier sans réponse : le second, abonné, voit `sendingKey()` à `K1`, et encore à `K1` après 50 ms. Verrou libéré : `sendingKey()` revient à `null` et l'abonné est prévenu. Second cas : le second onglet a aussi un `flush()` en attente, auquel le serveur répond 500 ; `sendingKey()` finit à `null` et `K1` reste dans la file. Mutations : la demande du verrou retirée ; `sendingElsewhere` remis à `null` dès le message. Preuve : les deux cas échouent sur le code actuel.
- [ ] 3.2 GREEN : corriger `connect()` de `photo-queue.ts` selon D5. Preuves : 3.1 passe, chaque mutation fait rougir un test au moins, et « tells the listeners of another tab » passe sans modification.
- [ ] 3.3 Documentation : `ARCHITECTURE.md`, ligne « File des photos », le rôle du verrou pour les autres onglets ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [ ] 3.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): forget the send of a tab that was closed`. Preuve : `git status` est vide.

## 4. Message hors ligne réservé aux écritures (design D6)

- [ ] 4.1 RED : dans `lib/offline.test.tsx`, poser un faux client par `http.setClient()` avant `installOfflineHandling()`, sur le `http` de `@inertiajs/react` importé après `vi.resetModules()`. Un test obtient l'erreur par `http.getClient().request({ method, url })`, puis la passe à `networkError`. Réécrire ainsi les deux tests de « write without network », et ajouter :
    - `POST /players` en attente, `GET /players` en échec : aucune alerte, et l'événement n'est pas annulé ; le `POST` échoue ensuite : une alerte « Hors ligne : rien n'a été envoyé. » et l'événement est annulé ;
    - après la fonction rendue par `installOfflineHandling()`, `http.getClient()` est le client d'origine.

  Remettre le client d'Inertia dans `afterEach`. Mutations : chaque erreur marquée sans lire la méthode ; l'erreur comparée par son adresse ; le client pas remis. Preuve : le premier cas ajouté échoue sur le code actuel, avec le message affiché pour le `GET`.
- [ ] 4.2 GREEN : corriger `offline.ts` selon D6, avec sa docblock. Preuves : 4.1 passe, chaque mutation fait rougir un test au moins, `grep -n "pendingWrites" resources/js/lib/offline.ts` ne rend rien, et `components/offline-banner.test.tsx`, `components/round-editor/editor-save-bar.test.tsx` et `layouts/app-layout.test.tsx` passent sans modification.
- [ ] 4.3 Documentation : `ARCHITECTURE.md`, ligne « Hors ligne dans l'application », comment une erreur réseau est rattachée à une écriture ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [ ] 4.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): keep the offline message for the writes that fail`. Preuve : `git status` est vide.

## 5. Correction en double et photo vide (design D7)

- [ ] 5.1 RED : dans `components/round-editor/autosave.test.ts`, Manu au trou 1 : 6 part, 5 est saisi et son délai passe pendant l'envoi, le premier `PUT` échoue, le renvoi part à 5 000 ms avec 5. `visibilitychange` vers `hidden` avant la réponse : toujours deux requêtes. Second cas : 4 est saisi pendant le renvoi, puis `hidden` 300 ms après : une troisième requête, `keepalive`, porte 4. Mutations : `queued` laissé vrai après un échec ; `flush()` qui ne fait rien pendant un envoi. Preuve : le premier cas échoue avec trois requêtes ; le second passe déjà et garde la règle.
- [ ] 5.2 GREEN : corriger `settle()` d'`autosave.ts`. Preuve : 5.1 passe, et chaque mutation fait rougir un test au moins.
- [ ] 5.3 `CHANGELOG.md`, une ligne sur la correction en double, puis `make format` et `make check` au vert. Commiter sous `fix(ui): send a correction once after a failed save`. Preuve : `git status` est vide.
- [ ] 5.4 RED : dans `components/import/decode-photo.test.ts`, `getContext` rend `null` et `toBlob` rend un JPEG : `decodePhoto` rejette, `toBlob` n'est pas appelé et l'image est fermée. Mutation : `?.drawImage` remis. Preuve : le test échoue parce que la promesse rend un JPEG, ce qui reproduit le bogue 33. L'affichage du refus et l'absence de photo gardée sont déjà prouvés par « shows « Format de photo non lisible… » » de `tests/pages/import-index.test.tsx`.
- [ ] 5.5 GREEN : corriger `decodePhoto()`. Preuve : 5.4 passe, et la mutation le fait rougir.
- [ ] 5.6 `CHANGELOG.md`, une ligne sur la photo vide, puis `make format` et `make check` au vert. Commiter sous `fix(ui): refuse a photo the browser cannot draw`. Preuve : `git status` est vide.

## 6. Vérification

- [ ] 6.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, à 390 px, sur le jeu de démonstration. `drive` ne sait ni répondre à la place du serveur ni casser le stockage : écrire un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser`, service worker contourné comme le dit `features/access.md`. `page.route` répond à chaque `POST /imports` : aucune vraie photo ne part, car sa lecture serait facturée. Sans clé d'IA, remplacer `readingEnabled` par `true` dans le document `/import` par `page.route`. Les pannes se font en remplaçant dans la page `IDBObjectStore.prototype.delete`, `IDBIndex.prototype.getAll` ou `HTMLCanvasElement.prototype.getContext`. À voir :
    - photo choisie, réponse 201, effacement en panne : message de réussite, rechargement partiel de `/import`, photo encore listée ; effacement réparé puis événement `online`, réponse 200 : même `upload_key`, « 1 photo envoyée. », section disparue ;
    - lecture en panne à l'ouverture : le message une fois, la liste des imports utilisable ;
    - « Retirer » en panne, puis réparé ;
    - deux onglets : `POST` du premier sans réponse, « Envoi d'1 photo… » dans le second, premier onglet fermé, `POST` du second répondu 500 : « Retirer » redevient actif sans rechargement ;
    - suppression d'un import retenue, rafraîchissement de `/import` coupé par `route.abort()` : aucun message hors ligne ; suppression coupée à son tour : le message s'affiche ;
    - correction : premier `PUT` coupé pendant qu'une autre valeur attend, renvoi retenu, événement `pagehide` : deux `PUT` en tout ;
    - `getContext` qui rend `null` : « Format de photo non lisible, exporte-la en JPEG » et aucun `POST`.

  Preuves : captures dans `reports/captures/surface-silent-failures/`, relues, la liste des requêtes et la console de chaque étape, sans « unhandled rejection ». Les erreurs réseau provoquées y sont attendues. Dire que les 201 viennent du script, donc que le nouvel import n'apparaît pas dans la liste.
- [ ] 6.2 Carte du skill, `.ai/skills/verify-golf-handicaps/features/scorecard-import.md`, « Gotchas » : comment simuler une panne du stockage et un onglet fermé, et ce que l'écran montre. Preuve : chaque ligne décrit un état capturé en 6.1.
- [ ] 6.3 Relire chaque scénario des deltas et nommer sa preuve, test ou capture. `make check` et `make openspec ARGS="validate --all --strict"` au vert. Commiter sous `docs: describe the storage failures of the import screen`. Preuve : la liste des scénarios est dans le compte rendu, et `git status` est vide.

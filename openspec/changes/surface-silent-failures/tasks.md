# Tasks

Les chemins sans racine sont sous `resources/js/`. Un test visé se lance par `make test-frontend FILES=<chemin depuis la racine du dépôt>`. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test, s'essaie, puis se retire avant la suivante. Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, `### Fixed`, en anglais. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

Panne du stockage dans un test : `vi.spyOn(IDBObjectStore.prototype, 'delete')` ou `vi.spyOn(IDBIndex.prototype, 'getAll')` qui lève `new DOMException('Disk failure', 'UnknownError')`, une seule fois par `mockImplementationOnce` quand la suite doit réussir.

## 1. La file rend toujours ce qui est parti (design D1, D2, D3)

- [x] 1.1 RED : dans `lib/photo-queue.test.ts`, deux photos mises en file avec la même clé (`crypto.randomUUID` rend `K1` deux fois). Attendu : la seconde mise en file rejette avec une erreur nommée `ConstraintError`. Mutation : `transaction.onerror` qui rejette avec `transaction.error`. Preuve : le test échoue parce que le rejet vaut `null`.
- [x] 1.2 GREEN : retirer `transaction.onerror` de `transact()`. Preuve : 1.1 passe, le reste du fichier aussi.
- [x] 1.3 RED : dans `lib/photo-queue.test.ts`, remplacer le `rejects.toThrow('Disk failure')` du test « forgets the photo being sent when the device fails to delete it after the send » par l'issue `sent: 1`, `sentKeys: [K1]`, `stopped: false` ; ses assertions sur `sendingKey` restent. Ajouter :
    - deux photos, premier effacement raté, deux réponses 201 : deux requêtes `fetch`, `sentKeys: [K1, K2]`, `list()` rend `K1` seule ; un second `flush()` avec une réponse 200 renvoie `K1` et vide la file ;
    - première photo refusée par un 413 et pas effacée, seconde reçue : `rejected` porte `K1` et « La photo dépasse 20 Mo », `sentKeys: [K2]`, `K1` reste ;
    - deux photos, la lecture de la file échoue après le premier envoi : `sentKeys: [K1]`, `stopped: true`, `K2` reste.

  Mutations : la clé pas retenue pendant le passage (borner le faux `fetch` à deux réponses, pour que le test échoue au lieu de tourner sans fin) ; le passage arrêté au premier effacement raté ; l'erreur de lecture pas attrapée. Preuve : ces tests échouent sur le code actuel.
- [x] 1.4 GREEN : corriger `drain()` selon D2, avec la docblock du fichier. Preuves : 1.3 passe, et chaque mutation fait rougir un test au moins.
- [x] 1.5 Dans `lib/photo-sync.test.tsx`, avant de toucher à `photo-sync.ts`, écrire cinq tests qui passent dès 1.4 et doivent le rester après 1.7. Dans chacun, `K1` est en file, un premier passage l'envoie et attend sa réponse, puis `uploadPhoto()` met `K2` en file :
    - `sendPendingPhotos()` envoie aussi `K2`, reçue (201) : son sort est `sent` ;
    - le même, `K2` refusée (422) : `rejected` ;
    - effacements toujours en panne (`mockImplementation`), `K1` et `K2` reçues (201) par `sendPendingPhotos()`, puis 500 au renvoi de `K1` par le passage d'`uploadPhoto()` : trois requêtes, « 2 photos envoyées. », sort `sent`, `K1` et `K2` restent dans la file ;
    - la même panne, et une troisième photo choisie par un second `uploadPhoto()` avant la réponse à `K1` ; `K1` et `K2` reçues, 500 à toutes les requêtes suivantes : `sent` pour `K2`, `kept` pour la troisième ;
    - photo partie par un autre onglet : le premier passage est un `flush()` appelé directement, dont `photo-sync.ts` ne voit pas l'issue. Une troisième photo entre en file avant la réponse à `K1` ; `K1` et `K2` reçues et effacées, 500 à la troisième dans les deux passages : sort de `K2` `sent`.

  Mutations, à essayer après 1.7 : seul le passage d'`uploadPhoto()` note un sort ; une seule photo suivie à la fois, le second `uploadPhoto()` prenant la place du premier ; `kept` rendu dès que le passage s'arrête, sans relecture. Preuve : les cinq tests passent après 1.4. Le troisième et le quatrième échouent avec l'ancien `drain()`, qui s'arrête au premier effacement raté.
- [x] 1.6 RED : les scénarios de la spec.
    - `lib/photo-sync.test.tsx`, à l'adresse `/import`, effacement raté et réponse 201 : le sort est `sent`, « Lecture en file d'attente. Tu peux envoyer la photo suivante. » s'affiche, `reload` est appelé une fois avec `['imports', 'pendingImports']`, `K1` reste. Toute lecture de la file en échec après la mise en file (`mockImplementation`) : le sort est `kept`, `fetch` n'est pas appelé.
    - `tests/pages/import-index.test.tsx`, effacement raté et réponse 201 : le message de réussite s'affiche, « Photo gardée sur le téléphone… » non, les tuiles sont actives, et la section « En attente d'envoi » montre la photo avec « Retirer » actif.

  Mutations : le sort lu seulement par une relecture de la file ; l'erreur de la relecture pas attrapée. Preuve : le cas de la lecture en échec est rouge avant 1.7, car `uploadPhoto()` rejette. Pour les autres, noter lesquels sont rouges avant 1.7 ; ceux que 1.4 a déjà rendus verts sont vus rouges en remettant l'ancien `drain()`.
- [x] 1.7 GREEN : `sendPendingPhotos()` et `uploadPhoto()` selon D3, avec la docblock d'`uploadPhoto()` et celle de `settled`. Preuves : 1.5 et 1.6 passent, et chaque mutation fait rougir un test au moins. La table vidée n'a pas d'effet visible, donc pas de test : montrer dans le diff que `settled` ne reçoit une clé que dans `uploadPhoto()`, et que le `finally` la retire.
- [x] 1.8 Documentation : `ARCHITECTURE.md`, ligne « File des photos » (effacement raté, lecture ratée) ; `DESIGN.md`, « Messages de l'écran Importer » (photo reçue mais pas effacée) ; `CHANGELOG.md`, deux lignes, sur la photo reçue que le téléphone n'efface pas et sur la cause gardée d'une erreur de la base locale. Preuve : les quatre lignes sont dans le diff.
- [x] 1.9 `make format`, puis `make check` au vert. Commiter sous `fix(ui): announce a photo the server took when the phone keeps its copy`. Preuve : `git status` est vide.

## 2. Lecture et retrait ratés sur l'écran Importer (design D4)

- [x] 2.1 RED : dans `components/import/pending-photos.test.tsx` :
    - lecture ratée à l'ouverture : une alerte « Photos en attente illisibles sur ce téléphone. Recharge la page. », pas de section ;
    - photos de 21:04 et 21:06 affichées, puis une mise en file dont la relecture échoue : l'alerte s'affiche et les deux heures restent ;
    - seconde lecture ratée après `toast.dismiss()` : aucune nouvelle alerte ; écran démonté puis remonté : l'alerte revient ;
    - « Retirer » raté : « Photo non retirée. Réessaie. », la photo reste avec « Retirer » actif ; second toucher réussi : la photo part.

  Mutations : le `catch` de la lecture retiré ; la liste vidée sur une erreur ; le message montré à chaque lecture ratée ; le `catch` de « Retirer » retiré. Preuve : ces tests échouent sur le code actuel.
- [x] 2.2 GREEN : les deux messages et l'export de `showError` dans `lib/photo-sync.ts`, puis `pending-photos.tsx` selon D4. Preuves : 2.1 passe, et chaque mutation fait rougir un test au moins.
- [x] 2.3 Dans `tests/pages/import-index.test.tsx`, lecture ratée à l'ouverture avec un import « Prêt à vérifier » : l'alerte s'affiche, le champ « Photo de la carte » et « Vérifier » sont actifs. Preuve : le test passe, et devient rouge si le `catch` de la lecture part.
- [x] 2.4 Documentation : `DESIGN.md`, « Messages de l'écran Importer », les deux textes ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [x] 2.5 `make format`, puis `make check` au vert. Commiter sous `fix(ui): say when the waiting photos cannot be read or removed`. Preuve : `git status` est vide.

## 3. Envoi suivi d'un onglet à l'autre, onglet fermé compris (design D5)

- [x] 3.1 RED : dans `lib/photo-queue.test.ts`, d'abord isoler les tests : retenir chaque `BroadcastChannel` créé pendant un test (classe dérivée posée par `vi.stubGlobal` dans `beforeEach`) et le fermer dans `afterEach`. Sans cela, les modules des tests précédents demandent aussi le verrou, et « two tabs flushing at the same time send each photo once » compte 16 demandes au lieu de 2. Preuve : le fichier passe sur le code actuel avec cette isolation. Puis étendre `fakeLocks()` d'une fonction qui libère le verrou de son détenteur, comme un onglet qui se ferme, et ajouter :
    - onglet fermé : deux modules chargés, `fetch` du premier sans réponse ; le second, abonné, voit `sendingKey()` à `K1`, et encore à `K1` après 50 ms. Verrou libéré : `sendingKey()` revient à `null` et l'abonné est prévenu ;
    - onglet fermé, puis envoi impossible : le second onglet a aussi un `flush()` en attente, auquel le serveur répond 500 ; `sendingKey()` finit à `null` et `K1` reste dans la file ;
    - onglet ouvert pendant l'envoi : le second module est chargé et abonné après le départ de `K1` ; `sendingKey()` y passe à `K1`, puis à `null` une fois la réponse 201 reçue ;
    - troisième onglet : pendant l'envoi de `K1`, un troisième module met une seconde photo (`K2`) en file, puis la retire ; 50 ms après chaque geste, `sendingKey()` vaut toujours `K1` dans le second, dont l'abonné a été prévenu.

  Mutations : la demande du verrou retirée ; `sendingElsewhere` remis à `null` dès le message ; la question `ask` pas publiée ; `enqueue()` et `remove()` qui publient `sending`. Preuve : les quatre cas échouent sur le code actuel.
- [x] 3.2 GREEN : corriger `connect()`, `changed()` et le type `Message` de `photo-queue.ts` selon D5. Preuves : 3.1 passe, chaque mutation fait rougir un test au moins, et « tells the listeners of another tab » et « two tabs flushing at the same time send each photo once » passent sans que leurs assertions changent.
- [x] 3.3 Documentation : `ARCHITECTURE.md`, ligne « File des photos », la question posée à l'ouverture du canal et le rôle du verrou pour les autres onglets ; `CHANGELOG.md`, deux lignes, sur l'onglet fermé et sur « Retirer » dans les autres onglets. Preuve : les lignes sont dans le diff.
- [x] 3.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): keep every tab aware of the photo being sent`. Preuve : `git status` est vide.

## 4. Message hors ligne réservé aux écritures (design D6)

- [x] 4.1 RED : dans `lib/offline.test.tsx`, poser un faux client par `http.setClient()` avant `installOfflineHandling()`, sur le `http` de `@inertiajs/react` importé après `vi.resetModules()`. Un test obtient l'erreur par `http.getClient().request({ method, url })`, puis la passe à `networkError`. Réécrire ainsi les deux tests de « write without network », et ajouter :
    - `POST /players` en attente, `GET /players` en échec : aucune alerte, et l'événement n'est pas annulé ; le `POST` échoue ensuite : une alerte « Hors ligne : rien n'a été envoyé. » et l'événement est annulé ;
    - après la fonction rendue par `installOfflineHandling()`, `http.getClient()` est le client d'origine.

  Remettre le client d'Inertia dans `afterEach`. Mutations : chaque erreur marquée sans lire la méthode ; l'erreur comparée par son adresse ; le client pas remis. Preuve : le premier cas ajouté échoue sur le code actuel, avec le message affiché pour le `GET`.
- [x] 4.2 GREEN : corriger `offline.ts` selon D6, avec sa docblock. Preuves : 4.1 passe, chaque mutation fait rougir un test au moins, `grep -n "pendingWrites" resources/js/lib/offline.ts` ne rend rien, et `components/offline-banner.test.tsx`, `components/round-editor/editor-save-bar.test.tsx` et `layouts/app-layout.test.tsx` passent sans modification.
- [x] 4.3 Documentation : `ARCHITECTURE.md`, ligne « Hors ligne dans l'application », comment une erreur réseau est rattachée à une écriture ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [x] 4.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): keep the offline message for the writes that fail`. Preuve : `git status` est vide.

## 5. Correction en double et photo vide (design D7)

- [ ] 5.1 RED : dans `components/round-editor/autosave.test.ts`, Manu au trou 1 : 6 part, 5 est saisi et son délai passe pendant l'envoi, le premier `PUT` échoue, le renvoi part à 5 000 ms avec 5. À partir de là :
    - arrière-plan : `visibilitychange` vers `hidden` avant la réponse, toujours deux requêtes ;
    - page fermée : le renvoi porte `keepalive: true`, ce qui laisse le navigateur le finir après la fermeture, alors que le premier `PUT` porte `false` ; `pagehide` avant la réponse, toujours deux requêtes ;
    - 4 saisi pendant le renvoi, puis `hidden` 300 ms après : une troisième requête, `keepalive`, porte 4 ;
    - 4 saisi pendant le renvoi, délai de 1 000 ms passé : toujours deux requêtes ; le renvoi accepté (204), une troisième porte 4, avec `keepalive: false`.

  Dernier cas, à part : 4 est saisi pendant les 5 s qui suivent l'échec ; 1 000 ms après, la deuxième requête porte 4 avec `keepalive: true`, et `pagehide` n'en ajoute pas.

  Mutations : `queued` laissé vrai après un échec ; `flush()` qui ne fait rien pendant un envoi ; `keepalive` pris du seul paramètre de `send()` ; le renvoi qui passe outre `inFlight`. Preuve : les cas « arrière-plan », « page fermée » et le dernier échouent sur le code actuel ; les deux autres passent déjà et gardent la règle.
- [ ] 5.2 GREEN : corriger `settle()` et `send()` d'`autosave.ts` selon D7, avec la docblock de `createCorrectionAutosave` (`keepalive` aussi après un échec). Preuve : 5.1 passe, et chaque mutation fait rougir un test au moins.
- [ ] 5.3 Documentation : `ARCHITECTURE.md`, ligne « Correction » de l'autosave, l'envoi qui suit un échec et se poursuit après la fermeture ; `CHANGELOG.md`, une ligne sur la correction en double. Puis `make format` et `make check` au vert. Commiter sous `fix(ui): send a correction once after a failed save`. Preuve : `git status` est vide.
- [ ] 5.4 RED : dans `components/import/decode-photo.test.ts`, `getContext` rend `null` et `toBlob` rend un JPEG : `decodePhoto` rejette, `toBlob` n'est pas appelé et l'image est fermée. Mutation : `?.drawImage` remis. Preuve : le test échoue parce que la promesse rend un JPEG, ce qui reproduit le bogue 33. L'affichage du refus et l'absence de photo gardée sont déjà prouvés par « shows « Format de photo non lisible… » » de `tests/pages/import-index.test.tsx`.
- [ ] 5.5 GREEN : corriger `decodePhoto()`. Preuve : 5.4 passe, et la mutation le fait rougir.
- [ ] 5.6 `CHANGELOG.md`, une ligne sur la photo vide, puis `make format` et `make check` au vert. Commiter sous `fix(ui): refuse a photo the browser cannot draw`. Preuve : `git status` est vide.

## 6. Vérification

- [ ] 6.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, à 390 px, sur le jeu de démonstration. `drive` ne sait ni répondre à la place du serveur ni casser le stockage : écrire un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser`, service worker contourné comme le dit `features/access.md`. `page.route` répond à chaque `POST /imports` : aucune vraie photo ne part, car sa lecture serait facturée. Sans clé d'IA, remplacer `readingEnabled` par `true` dans le document `/import` par `page.route`. Les pannes se font en remplaçant dans la page `IDBObjectStore.prototype.delete`, `IDBIndex.prototype.getAll` ou `HTMLCanvasElement.prototype.getContext`. À voir :
    - photo choisie, réponse 201, effacement en panne : message de réussite, rechargement partiel de `/import`, photo encore listée ; effacement réparé puis événement `online`, réponse 200 : même `upload_key`, « 1 photo envoyée. », section disparue ;
    - lecture en panne à l'ouverture : le message une fois, la liste des imports utilisable ;
    - « Retirer » en panne, puis réparé ;
    - deux onglets : `POST` du premier sans réponse, « Envoi d'1 photo… » dans le second, premier onglet fermé, `POST` du second répondu 500 : « Retirer » redevient actif sans rechargement ;
    - `POST` du premier onglet sans réponse, puis écran Importer ouvert dans un second : « Envoi d'1 photo… » et « Retirer » désactivé dans le second ; photo gardée depuis un troisième onglet : « Retirer » reste désactivé sur la première photo ;
    - suppression d'un import retenue, rafraîchissement de `/import` coupé par `route.abort()` : aucun message hors ligne ; suppression coupée à son tour : le message s'affiche ;
    - correction : premier `PUT` coupé pendant qu'une autre valeur attend, renvoi retenu, événement `pagehide` : deux `PUT` en tout ;
    - `getContext` qui rend `null` : « Format de photo non lisible, exporte-la en JPEG » et aucun `POST`.

  Preuves : captures dans `reports/captures/surface-silent-failures/`, relues, la liste des requêtes et la console de chaque étape, sans rejet non géré venu de `photo-queue.ts`, `photo-sync.ts`, `pending-photos.tsx` ou `import-upload.tsx`. Sont attendus : les erreurs réseau provoquées, et le rejet `HttpNetworkError` qu'Inertia laisse sans gestionnaire pour chaque lecture coupée, parce que `networkError` n'est pas annulé (D6). Dire que les 201 viennent du script, donc que le nouvel import n'apparaît pas dans la liste.
- [ ] 6.2 Carte du skill, `.ai/skills/verify-golf-handicaps/features/scorecard-import.md`, « Gotchas » : comment simuler une panne du stockage et un onglet fermé, et ce que l'écran montre. Preuve : chaque ligne décrit un état capturé en 6.1.
- [ ] 6.3 Relire chaque scénario des deltas et nommer sa preuve, test ou capture. `make check` et `make openspec ARGS="validate --all --strict"` au vert. Commiter sous `docs: describe the storage failures of the import screen`. Preuve : la liste des scénarios est dans le compte rendu, et `git status` est vide.

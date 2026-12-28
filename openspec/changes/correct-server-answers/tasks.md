# Tasks

Un test visé se lance par `make test-backend FILES=<chemin>` ou `make test-frontend FILES=<chemin>`. Chaque mutation nommée s'écrit dans le commentaire de tête du fichier de test, s'essaie, puis se retire avant la suivante. Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, `### Fixed`, en anglais. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Refus détaillé d'une carte incohérente (BUG-19, design D1)

- [x] 1.1 RED : dans `tests/Unit/Rounds/RoundCardChecksTest.php`, remplacer « the problem count reads in French » par un test de `RoundCardChecks::problemSummary()`, en littéraux : un problème, « Par 6 hors de 3 à 5 » ; deux différents, « Somme aller 36 ≠ OUT 38 · OUT + IN 72 ≠ TOT 70 » ; 18 cases vides puis un score, « Case vide (×18) · Score 16 hors de 1 à 15 » ; une ligne sans joueur puis deux cases vides, « Ligne sans joueur · Case vide (×2) », le cas déjà attendu par `resources/js/components/round-editor/editor-save-bar.test.tsx` ; deux messages identiques séparés par un autre, regroupés à la place du premier. Mutations : le regroupement retiré ; « (×1) » ajouté à un message seul. Preuve : le test échoue parce que la méthode n'existe pas.
- [x] 1.2 RED : attendre les messages précis dans les tests existants.
    - `tests/Feature/Rounds/RoundActionsTest.php` : « Par 6 hors de 3 à 5 » à la création et à la correction.
    - `tests/Feature/Rounds/RoundPagesTest.php` : le toast « Par 6 hors de 3 à 5 » ; ajouter la même carte par `postJson`, 422 et exactement `{ "error": "Par 6 hors de 3 à 5" }`, et la correction d'un round par `PUT`, refusée avec le même toast et sans changement. Renommer le test dont le nom parle du compte.
    - `tests/Feature/Imports/SaveImportedRoundTest.php` : « Somme aller 36 ≠ OUT 38 », et avec un TOT de 70, « Somme aller 36 ≠ OUT 38 · OUT + IN 72 ≠ TOT 70 », sans round ni alias.

  Mutation : le compte remis dans `IncoherentRoundCard`. Preuve : ces tests échouent en montrant « 1 problème à corriger » ou « 2 problèmes à corriger ».
- [x] 1.3 GREEN : écrire `problemSummary()`, l'utiliser dans `IncoherentRoundCard`, retirer `RoundCardChecks::problemCountLabel()` et corriger les docblocks des deux classes et le commentaire de `problemCountLabel` dans `resources/js/lib/round-checks.ts`. Preuves : 1.1 et 1.2 passent, `grep -rn problemCountLabel app tests` ne rend rien, et `editor-save-bar.test.tsx` passe sans modification : l'éditeur garde ses messages et son compte.
- [x] 1.4 Documentation : `ARCHITECTURE.md`, « Contrôles doubles », ce que dit le refus ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [x] 1.5 `make format`, puis `make check` au vert. Commiter sous `fix: name the problems of a refused round card`. Preuve : `git status` est vide.

## 2. Recherche de rating (BUG-18 et BUG-11, design D2, D6)

- [x] 2.1 RED : dans `tests/Feature/Courses/LookUpCourseRatingTest.php`, passer par la file comme « through the queue, two 503 end the lookup in failure ». `SgtScorecardReader::fake()` reçoit une fonction qui lève l'erreur de l'IA ou rend `billedSgtReading(bethpageSgtReading())`. Cas :
    - deux `ProviderOverloadedException` : `Failed`, « Lecture IA indisponible » ;
    - deux `RequestException` de statut 401 : la même note ;
    - IA en erreur, puis lecture réussie : `Proposed`, sans note ;
    - IA en erreur, puis carte SGT en 503 : « SGT injoignable » ;
    - liste SGT en 503, puis IA en erreur : « Lecture IA indisponible » ;
    - `failed()` appelé avec une `TimeoutExceededException` : « Lecture IA indisponible » ;
    - `failed()` appelé avec une `RuntimeException` quelconque : « SGT injoignable » ;
    - liste SGT normale, puis carte SGT en 200 avec une page HTML aux deux tentatives, l'IA simulée levant une `RequestException` de statut 400 : `Failed`, « SGT injoignable », et `SgtScorecardReader::assertNeverPrompted()`.

  Dans `tests/Feature/Integrations/SgtClientTest.php` : `scorecard(30)` lève `SgtUnavailable` pour un corps 200 qui est une page HTML, et pour un corps vide. « a missing scorecard is unavailable » sert maintenant l'image de référence avec le statut 404 : avec « Not Found », le contrôle du JPEG le ferait passer même sans `throw()`.

  Mutations : `RequestException` retirée de la règle ; `TimeoutExceededException` retirée ; la note de l'IA écrite pour toute exception ; le contrôle du JPEG retiré de `SgtClient::scorecard()` ; `throw()` retiré de `SgtClient`. Preuve : les cas qui attendent « Lecture IA indisponible » échouent avec « SGT injoignable » ; le cas de la page HTML échoue parce que l'IA est appelée ; les deux corps illisibles de `SgtClientTest.php` échouent, faute d'exception ; les autres passent déjà et gardent la règle.
- [x] 2.2 GREEN : choisir la note dans `LookUpCourseRating` et contrôler la signature JPEG dans `SgtClient::scorecard()` selon D2, avec leurs docblocks et celle de `SgtUnavailable`. Preuves : 2.1 passe, « the scorecard of a course comes back as served » et « through the queue, two 503 end the lookup in failure » passent sans modification, et chaque mutation fait rougir un test au moins.
- [x] 2.3 RED : dans `tests/Unit/Courses/SgtCourseMatcherTest.php`, « 東京 », « — », « 東京 & 大阪 » et « & » au par 72 sur la liste de référence donnent `none` ; une liste qui ne contient qu'un parcours « 東京 » par 72 donne `none` pour « CALA NOVA » ; une liste qui ne contient qu'un parcours « 東京 & 大阪 » par 72 donne `none` pour « HIGHLAND LINKS », un nom qui contient « and ». Dans `LookUpCourseRatingTest.php`, un round sur « 東京 / White » et un round sur « 東京 & 大阪 / White », par 72, finissent en `NotFound`, sans candidat. Mutations : la garde sur le nom cherché retirée ; la garde sur le nom SGT retirée ; la garde réduite au seul nom normalisé vide, pour le nom cherché puis pour le nom SGT. Preuve : les huit cas échouent en rendant des candidats.
- [x] 2.4 GREEN : corriger `SgtCourseMatcher::match()` selon D6, la garde lue sur le nom avant le remplacement de « & » par « and », avec la docblock. Preuves : 2.3 passe, le reste du fichier passe sans modification, dont le cas « ampersand » de `normalizeName()` et « DIAMOND HAWK », `make arch-test` passe, et chaque mutation fait rougir un test.
- [x] 2.5 Documentation : `ARCHITECTURE.md`, « Recherche par le worker » (quelle panne donne quelle note), « Intégration Simulator Golf Tour » (une carte qui n'est pas un JPEG lève `SgtUnavailable`) et « Correspondance pure » (nom sans lettre latine ni chiffre, « & » non compté) ; `CHANGELOG.md`, trois lignes : la note, la carte illisible qui ne part plus à l'IA, le nom sans lettre latine ni chiffre. Preuve : les lignes sont dans le diff.
- [x] 2.6 `make format`, puis `make check` au vert. Commiter sous `fix: blame the right service when a rating lookup fails`. Preuve : `git status` est vide.

## 3. Requêtes mal formées et import supprimé (BUG-17, BUG-57 et BUG-13, design D3, D4, D5)

- [x] 3.1 RED : dans `tests/Feature/Players/PlayersPageTest.php`, `postJson('/players', ['name' => ['Gab']])` et `patchJson` sur Manu répondent 422 avec une erreur sur `name`, sans créer ni renommer. Mutation : `bail` retiré. Preuve : les deux répondent 500.
- [x] 3.2 GREEN : ajouter `bail` en tête des règles de `PlayerNameRequest`. Preuve : 3.1 et le reste du fichier passent, « Le nom est obligatoire » et « Ce joueur existe déjà » compris.
- [x] 3.3 RED : les écritures sur « 12 », avec une session puis sans.
    - `tests/Feature/Rounds/RoundPagesTest.php` : `PUT` et `DELETE /rounds/12` répondent 404, et un round existant ne change pas. Sans session, `deleteJson` répond 401 `{ "error": "Session requise" }`.
    - `tests/Feature/Imports/ImportPagesTest.php` : `DELETE /imports/12`, `POST /imports/12/round` et `POST /imports/12/reading` répondent 404 ; `deleteJson` sans session, 401.
    - `tests/Feature/Imports/ImportCorrectionTest.php` : `putJson('/imports/12/correction')` répond 404, exactement `{ "error": "Import introuvable" }`.

  Mutation : `whereUuid()` remis sur une de ces routes. Preuve : chaque demande répond 405.
- [x] 3.4 GREEN : retirer `whereUuid()` des six écritures de `routes/web.php` selon D4, avec un commentaire qui remplace celui des routes de rating. Preuves : 3.3 passe, `tests/Feature/ProtectedRoutesTest.php` et `RoundComparePageTest.php` passent sans modification.
- [x] 3.5 RED : dans `ImportCorrectionTest.php`, un écouteur `Import::retrieved` supprime la ligne par une requête quand la route charge l'import. Le `PUT` répond 404, exactement `{ "error": "Import introuvable" }`. Mutation : `ImportBeingRead` levé quand l'import a disparu. Preuve : le test échoue avec 409 « Lecture en cours ».
- [x] 3.6 GREEN : corriger `SaveImportCorrection` et `ImportCorrectionController` selon D5, avec leurs docblocks. Preuves : 3.5 passe, les 409 « Lecture en cours » et « Cette carte est déjà enregistrée » du fichier passent sans modification, ainsi que le cas 404 de `resources/js/components/round-editor/autosave.test.ts`, qui prouve l'arrêt de la sauvegarde.
- [x] 3.7 `CHANGELOG.md`, trois lignes. Puis `make format` et `make check` au vert. Commiter sous `fix: answer malformed writes and late corrections with the right status`. Preuve : `git status` est vide.

## 4. Tri de la suggestion et seeders (BUG-16 et BUG-23, design D7, D8)

- [x] 4.1 RED : dans `tests/Feature/Rounds/VirtualMatchSuggestionTest.php`, Gab et « alex » sur le même round du 2026-11-18 : « alex » vient avant Gab. « alex » le 2026-11-18 et Gab le 2026-11-17 : Gab vient avant. Mutation : `orderBy('players.name')` remis. Preuve : le premier cas échoue avec Gab en tête ; le second passe déjà.
- [x] 4.2 GREEN : trier selon D7. Preuve : 4.1 et le reste du fichier passent.
- [x] 4.3 RED : les gardes des seeders, disque `photos` simulé, message attendu en littéral (D8).
    - `tests/Feature/Seeders/DemoDatabaseSeederTest.php` : `DemoRoundsSeeder` lancé seul sur une base avec Gab, Manu, Sean et un round dont la photo est sous `rounds/` : il lève, la photo reste, un seul round. `DemoDatabaseSeeder` sur une base qui n'a qu'un import avec sa photo : il lève, aucun joueur, la photo reste. Mettre à jour le message des deux tests de refus existants. Dans « two runs on an emptied base write the same rounds », ajouter `Import::query()->delete();` aux suppressions entre les deux passes, avec l'import de `App\Models\Import` : les imports de démonstration n'ont pas de round, donc aucune cascade ne les efface. Ses valeurs attendues ne changent pas.
    - `tests/Feature/Seeders/DemoImportsSeederTest.php` : `DemoImportsSeeder` lancé seul à côté d'un import avec photo : il lève, la photo reste, un seul import, aucune ligne d'`ai_usage`.

  Mutations : chaque garde retirée ; la garde placée après `deleteDirectory()`. Preuve : les nouveaux cas et les deux tests de refus échouent, faute d'exception ou sur l'ancien message ; « two runs on an emptied base write the same rounds » passe déjà avec sa suppression en plus.
- [x] 4.4 GREEN : écrire les trois gardes et le message partagé dans `DemoSeeder`. Preuves : 4.3 passe, « two runs on an emptied base write the same rounds » compris, avec le seul ajout de 4.3 ; les tests qui posent `rounds/stale.webp` et `imports/stale.webp` sur une base vide passent sans modification, et chaque mutation fait rougir un test au moins.
- [x] 4.5 Documentation : `ARCHITECTURE.md`, les deux lignes « Données de développement » ; `CHANGELOG.md`, deux lignes. Preuve : les lignes sont dans le diff.
- [x] 4.6 `make format`, puis `make check` au vert. Commiter sous `fix: keep the photos when a demo seeder runs alone`, avec le tri de la suggestion dans le corps du message. Preuve : `git status` est vide.

## 5. Fichiers partiels des sauvegardes (BUG-24, design D9)

Pas de test versionné : la preuve est la coupure du vrai service. Aucune cible du Makefile ne lance `backup` seul, donc la commande est, sous bash :

```sh
dc() { docker compose -p csa-backup -f docker-compose.yml -f docker-compose.smoke.yml --env-file docker/smoke.env "$@"; }
```

- [ ] 5.1 RED, avant de toucher au fichier : `dc up -d --wait pgsql backup`. Avec `psql` dans `pgsql`, créer une table `t`, puis tenir `lock table t in access exclusive mode` avec `pg_sleep(40)` dans une transaction lancée par `dc exec -d` : `pg_dump` ouvre son fichier, puis attend. Couper deux dumps : deux fois `dc kill backup`, `dc start backup`, 3 s d'attente ; puis un dernier `dc kill backup`. Une fois le verrou rendu, `dc start backup` et lister `/backups`. Preuve : la liste montre deux `.dump.partial` à côté de deux `.dump`.
- [ ] 5.2 GREEN : ajouter `rm -f /backups/golf-*.dump.partial` en tête de la boucle de `docker-compose.yml`, et le dire dans le commentaire du service. `dc up -d --wait pgsql backup`, puis lister `/backups`. Preuve : plus aucun `.partial`, et les deux `.dump` de 5.1 sont là, à côté du nouveau.
- [ ] 5.3 Avec le correctif, reprendre le verrou, couper un dump, lister `/backups`, puis relancer `backup` une fois le verrou rendu et lister de nouveau. Preuve : la première liste montre un `.partial`, la seconde aucun, avec tous les `.dump` d'avant et un nouveau. Finir par `dc down -v` ; `docker ps -a` et `docker volume ls` ne montrent plus rien de `csa-backup`.
- [ ] 5.4 Documentation : `docs/deployment.md`, « Sauvegarde », ce que devient un dump interrompu, à la place de « Un dump interrompu ne laisse aucun fichier » ; `ARCHITECTURE.md`, « Sauvegardes » ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [ ] 5.5 `make check` au vert. Commiter sous `fix(docker): remove the partial dumps left by an interrupted backup`. Preuve : `git status` est vide.

## 6. Vérification

- [ ] 6.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, à 390 px, sur le jeu de démonstration. `make data-save` d'abord. À voir :
    - `/courses` : remettre la ligne « PAYNES VALLEY / Blue » en recherche, puis appeler `LookUpCourseRating::failed()` avec une `ProviderOverloadedException` par `artisan tinker`, sans rien envoyer à l'IA. La ligne fermée montre « Recherche échouée » et « Lecture IA indisponible » ; ouverte, « Relancer la recherche » et la saisie à la main ;
    - `/rounds/new` : une carte complète dont le `POST /rounds` est modifié en route (par de 6 au trou 3) par un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser`, service worker contourné comme le dit `features/access.md`. Le toast dit « Par 6 hors de 3 à 5 », et la carte saisie reste à l'écran ;
    - le même écran, par de 6 saisi à la main : la barre dit « Par 6 hors de 3 à 5 », le bouton « 1 problème à corriger ».

  Preuves : captures dans `reports/captures/correct-server-answers/`, relues, et la console de chaque étape.
- [ ] 6.2 Carte du skill, `.ai/skills/verify-golf-handicaps/features/` : dans `courses-and-players.md`, comment montrer une recherche échouée à cause de l'IA et ce que la ligne affiche ; dans `rounds.md`, le toast d'une carte refusée par le serveur. Preuve : chaque ligne décrit un état capturé en 6.1.
- [ ] 6.3 Relire chaque scénario des six deltas et nommer sa preuve, test, capture ou sortie de 5.1 à 5.3. `make check` et `make openspec ARGS="validate --all --strict"` au vert. Commiter sous `docs: map the refusals and lookup failures for the browser pass`. Preuve : la liste des scénarios est dans le compte rendu, et `git status` est vide.

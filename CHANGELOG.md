# Changelog

All notable changes to this application, version by version. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html). The current version is in `version.txt`.

## [Unreleased]

### Added

- `make pipeline ISSUE=<n>`: starts from the title and body of an open issue of the maintainer; the pull request closes it when merged.
- `make factory`: takes the open issues of the maintainer labelled `factory` one by one, by number, to a merged pull request: pipeline without questions, wait for the CI, follow-up issue for the minor points, rebase merge; it stops at the first failure with a desktop notice and resumes where it stopped; see ADR 0021.
- Pipeline: the questions the factory answers with the recommended answer are listed in the pull request.
- `make browser-stop`: closes the Chrome of `make browser` without stopping Vite; `make dev-stop` still does both.

### Changed

- Round editor: one write at a time. While the round is saved or a player created, « Enregistrer », « Enregistrer quand même » and every « Créer » wait for the answer; the cells and fields stay editable.
- Players page: one write at a time. While a player or an alias is sent, every send button of the page waits for the answer; the fields, « Modifier » and « Fermer » stay active.
- Import page: one relaunch or deletion at a time. « Relancer la lecture » and « Supprimer » of every import wait for the answer; the links of the other imports and the sending of photos stay active.
- Net leaderboards: the round page, the home page, the list of rounds and the virtual match share one computation of the playing handicap, the net and the rank; no displayed number changes.
- Writes sent with `fetch`: one module holds the security token, its renewal, the reading of the answer and the forgetting of the prefetched pages.
- Tests: the round cards are built by `RoundCardShape::card()`, as in the application; `RoundCard::fromArray()`, which only the tests called, is removed.
- Courses page: the rules of the list (open rows, search, sort, pages, focus) live in one module tested without a render; nothing changes on screen.
- Pipeline: a session that stops on a question also gives the answer it recommends, or says it has none; the stop message shows both.
- Pipeline review: a `medium` bug or security flaw is now corrected like a `high` one, instead of ending as a minor point; the category comes from a closed list.
- `make lint` also checks the lint rules and the types of the primitives in `resources/js/components/ui`.
- Agent guidelines: the deployment section points to `docs/deployment.md`.
- Keyboard focus outline: the editor cells, the score card and the virtual match controls take the single rule of `base.css`; nothing changes on screen.
- List of rounds: the gross of each player comes from the saved statistics, one query less. A round whose player has none, which no write produces, is now an error instead of a round without net winner.
- Rounds and imports: one reading of the holes and strokes of a saved round, of the printed totals and of the limit of four players; nothing changes on screen.
- Handicaps and courses: one window of 20 rounds, one budget note, simpler reads; no displayed number changes.
- Success messages: every controller sends them through one helper; the texts do not change.
- Round editor: a cell of « Distances » fades to amber in 150 ms when it becomes an error, like the score cells; at once under reduced motion.
- Round editor: the types of the grid say which rows have totals; unused props, aliases and guards are removed.
- Front end: one helper for the error messages born in the page, one reduced-motion hook and one two-second refresh; nothing changes on screen.
- Front end: one text for the trend of an index, the rating of the chosen course, the name of a course and the sums of a score card; nothing changes on screen.
- Tests: the helpers copied between the PHP test files have one copy in `tests/Pest.php`; what the tests check does not change.
- Tests: the helpers and reference data copied between the React test files have one copy in `resources/js/tests`; what the tests check does not change.
- Tests: the waiting orb, the photos of the queue, the offline device and the reading of a stylesheet are each simulated or written once in `resources/js/tests`; what the tests check does not change.
- `make test-frontend` also runs the tests of `.ai/skills`.
- `verify-golf-handicaps` map: the fragment check goes through the browser history, the only way to see the defect; new checks for « Golf » on the home page the history leads back to, a login cut by the network, the first round of a player, an index that changes before another player is chosen, and a session closed in between.
- `verify-golf-handicaps`: a section says how to check a scenario that needs `make dev`, started only once `drive doctor` passes.
- `verify-golf-handicaps`: a pass that needs `make dev` ends by checking that Vite still answers; if it stopped, the pass is done again.
- `verify-golf-handicaps` map: a check that the service worker takes over the first page opened, from a browser without service worker nor cache.
- `verify-golf-handicaps` map: how to get an import that opens with a distance already in error.
- Design guide: the keyboard focus line names the four components that still draw their own outline.
- Design guide: the line of the contrast test names the three colours and three aliases it compares with the hex table.
- Tests: the list of rounds is read after an import is saved; an import saved without the statistics of its players now turns a test red.
- Architecture guide and ADR 0010: `Whs` computes the course handicap and `NetRanking` the playing handicap; they no longer announce a one-for-one port.
- Tests: `AccessTest` and `PendingImportsShareTest` name the scenarios they prove since their duplicates were removed.
- Tests: the shared stylesheet reader says that it takes no nested rule.
- `verify-golf-handicaps`: a session stops when a browser it did not start refuses to be driven, or that `make browser` reports as already running, instead of closing it.
- ADR 0018 and the comments of the React tests: they no longer say that a real Inertia visit cannot run under jsdom, and point to `login-visit.test.tsx`, which plays one.
- ADR 0005: the loaded configuration is compared before and after every Laravel upgrade too, since a default the project no longer writes may change.
- `verify-golf-handicaps` map: the check of an index that changes before another player is chosen asks for a round that changes it, and to see that it did; a first code cut by the network is described.

### Fixed

- Round editor: removing a line of players no longer moves the empty cells marked in error to another line, nor clears those of the lines that stay.
- Round editor: the name of a new player stays in its field when « Créer » gets no answer, offline for example.
- Virtual match page: the course of the address is matched as everywhere else, so the link of a round saved as « istanbul » opens « İSTANBUL » with its players instead of the first course.
- Import page: a photo kept on the device and sent from another page now shows up; the prefetched pages are forgotten as after any other write.
- Correction of an import: a cell corrected just before leaving the screen is no longer overwritten when the import is opened again.
- Correction of an import: when the security token has expired, the automatic save renews it and sends the correction again instead of stopping for good.
- Import of a card: when the server cannot write the photo, it answers with an error instead of creating an import without photo, and the phone keeps the photo to send it again.
- Correction of an import: a score put back to its saved value while a save is on its way, or after a failed one, is now sent; the server no longer keeps the value in between.
- Photos kept on the phone: the local database is opened again after a failed opening or after the browser closed it, without reloading the application.
- Virtual match page: the « + Ajouter » list opens above the tab bar instead of behind it.
- Import page: a photo the server took is announced and the list of imports reloaded even when the phone fails to delete its copy; the next photos still leave, and the copy goes with the next send without a second import.
- Photos kept on the phone: an error of the local database keeps its cause, a full storage for example, instead of being empty.
- Import page: a message says when the waiting photos cannot be read, once per opening of the page, and when « Retirer » fails; the photos already shown stay in the list.
- Import page: a tab closed while it sends a photo no longer leaves « Envoi d'1 photo… » on screen nor « Retirer » disabled in the other tabs.
- Import page: « Retirer » stays disabled on the photo being sent in every tab, also in a tab opened during the send and when another tab keeps or removes a photo.
- Offline: « Hors ligne : rien n'a été envoyé. » shows only when a write fails; a list refresh or a prefetched page cut by the network while a write waits for its answer no longer triggers it.
- Correction of an import: a correction sent again after a failed save is no longer sent twice when the application goes to the background or is closed; the browser finishes that send after the page is closed.
- Import page: a photo the browser decodes but cannot draw, short of memory for example, shows « Format de photo non lisible, exporte-la en JPEG » instead of leaving empty.
- Round cards: when the server refuses a card, it names the problems, « Par 6 hors de 3 à 5 » for example, instead of giving only their number.
- Rating lookup: when the AI is down or the lookup runs out of time, the course shows « Lecture IA indisponible » instead of « SGT injoignable ».
- Rating lookup: an SGT scorecard that is not a JPEG, a maintenance page for example, is no longer sent to the AI; the lookup is tried again, then ends on « SGT injoignable ».
- Rating lookup: a course name without any latin letter nor digit, « 東京 » or « 東京 & 大阪 » for example, ends on « Introuvable sur SGT » instead of offering unrelated courses, and such an SGT course is no longer offered for another name.
- Players: a name sent as a list, when adding or renaming a player, is a validation error (422) instead of a server error (500).
- Rounds and imports: a write on an identifier that is not a UUID, `/rounds/12` for example, answers 404 as the page does, instead of 405.
- Correction of an import: when the import is deleted while the correction is being saved, the server answers « Import introuvable » (404) instead of « Lecture en cours » (409).
- Round page: the players suggested for a virtual match on the same date are sorted by name without regard to case, as on the players page.
- Demonstration data: `DemoRoundsSeeder` and `DemoImportsSeeder` run alone refuse a base that already has a round or an import instead of erasing its photos; `make demo` is unchanged.
- Backups: each pass of the `backup` service first removes the `.partial` files left by interrupted dumps, which stayed in the volume forever.
- Development: `make test-frontend`, `make test` and `make check` no longer make the pages served by a running `make dev` lose their fonts; Vitest loads the Vite configuration without them.
- Handicaps page and index computation page: choosing a player also reloads the players, so the index, its trend and « PROVISOIRE » match the rounds shown when another member has just saved one.
- Handicaps page: the bars of the differentials are scaled on the 20 rounds drawn; an older, greater differential no longer flattens them.
- Handicaps page: when the index of the player shown has just changed, choosing another player fades out that index; the one before it no longer comes back for 140 ms.
- Tabs: when the history leads back to an address with a fragment, `/rounds#x` for example, touching the tab of the page scrolls it back to the top instead of loading it again, the page is no longer prefetched for itself nor its entrance replayed, and the tab stays current.
- Login page: while a code is sent again after a refusal, the field is no longer marked invalid nor described by a message that is not on screen; both come back if the code is refused again.
- Tests: several tests that stayed green when the code they name was wrong now fail, among them the latest round of the home page when two rounds were played the same day.
- Tests: the score at par of the round editor, the index and the large « 0 » of the strokes page, and the `/build/` rule of the service worker are now checked.
- Tests: `make test-backend` no longer overwrites then deletes a real report of `reports/perf/`, and a variable absent from the environment stays absent after a test.
- Development: pages no longer call a server renderer that does not exist while `make dev` runs, which also made most page tests of `make test-backend` answer 500.
- Tests: the session lifetime and encryption are tested with the defaults production uses; in an existing `.env`, remove `SESSION_LIFETIME` and `SESSION_ENCRYPT` to get the same.
- Types: a module that uses a function of the service worker without importing it now fails `make lint` instead of the browser.
- Source archives of a release: `CHANGELOG.md` is included, so the test suite passes from the archive.
- Calendar primitive: the arrows move the focus by themselves; the date field no longer needs its own relay.
- Tests: a rating removed by a request without a session would now be seen; the test only counted the rows, which a removal keeps.
- Tests: opening the application without network, removing one of two players of the same round from a virtual match, and the double bogey at two over par are now checked.
- Tests: « Golf » without a link on the home page the history leads back to, a login left without answer after a refusal, and the two floors of the differential bars (110 px for 1.0, never under 4 px) are now checked.
- Tests: the background of a score over par in the round editor is checked again.
- Tests: a send button missing from the course being sent, and the empty correction link missing from the import being read again, turn a test red again.
- Pipeline and factory: a lock released while another run takes it no longer stops that run with a raw `ENOENT`; a disk that refuses the lock gets a message that says so.
- Pipeline: checking whether a browser is available no longer stops a running `make dev` nor closes a Chrome opened before the pipeline; a Chrome left open by a session is closed when the run ends.
- `verify-golf-handicaps` driver: a browser that answers but refuses to be driven gets its own message, with the cause and `make browser-stop`; `drive doctor` reports it too.
- `verify-golf-handicaps` driver: a port held by a program that is not a browser gets its own message, which says to choose another `CDP_PORT`; `drive doctor` reports it too.
- `make browser`: a launch that fails after 15 s closes the Chrome it started, which kept the profile and made the next launch on another port fail.
- `make browser`: refuses to start while its Chrome is already running on another port or no longer answers, and names its PID, instead of losing track of it.
- `make browser-stop`: waits for Chrome to exit and forces it after 5 s, so a frozen one is closed too.
- Pipeline and factory: on a read-only disk, the message about the lock also shows when the folder of the runs does not exist yet.

### Removed

- `golf:import-sqlite` and its code: the one-time import of the Next.js base is done.
- Cutover procedure of `docs/deployment.md`, replaced by a short section that keeps a copy of the Next.js base and photos off the server before its volume is deleted.
- Configuration: the `ai`, `auth`, `logging`, `mail` and `services` files, equal to the defaults of Laravel and its packages for every setting in use.
- Configuration: the settings of MySQL, MariaDB, SQL Server, SQLite, Redis, Memcached, DynamoDB, SQS, Beanstalkd, S3, Swoole and RoadRunner, which the application never uses.
- Configuration: the blocks of `cache`, `database`, `filesystems` and `queue` equal to the defaults of Laravel; every loaded value stays the same.
- `.env.example`: the variables of services the application does not have and those that repeat a default.
- `package.json`: the scripts `build:ssr`, `check`, `check:fix` and `types:check`; `make lint` is the only type check.
- Dependencies nothing uses: `concurrently`, `date-fns` as a direct dependency, `@laravel/multiplex`, three platform binaries, `laravel/pail` and `pestphp/pest-plugin-drift`, with the `composer dev` script.
- `.npmrc`, whose only setting PNPM ignored.
- Template leftovers: `public/.htaccess`, `pint.json`, the unused `.form()` variants of Wayfinder, and tool settings without effect or equal to the defaults.
- Service worker: the deletion of caches under other names, which no version ever created.
- Docker and CI: the autoloader built in the `vendor` stage and never read, variables equal to the defaults, the Ignition variable, job names equal to their identifiers and a publication condition that never decided.
- Calendar primitive: ranges, week numbers, right-to-left classes and the button variant, which no screen used.
- Primitives nothing rendered: `table`, `separator`, and the unused parts and options of `field`, `popover`, `alert-dialog`, `alert` and `native-select`.
- Button and badge variants and sizes no screen asked for; `default` is the only neutral badge.
- Styles nothing used: utility classes and rules of `base.css` that Tailwind already sets, seven shadcn color aliases, unused duration and z-index tokens, and the `BrandMark` drawing, whose colors were outdated.
- PHP playing handicap and provisional mark that no page read, and the `source` of a rating sent to the Courses page, which never showed it.
- The application name shared with every page, which no page read.
- Laravel template leftovers in PHP: the `inspire` command, the password rule of an application without passwords, comments and members equal to the framework's; and `WorkerHeartbeat::isFresh()`, which only its tests called.
- Fields sent to the pages that no page read: the index before the round in the leaderboards, the status of an import on its own screen, the colour of the suggested players and of the lines of a score card, and two counts of the STATS block.
- Front-end code nothing used: two number formatters, optional props every caller filled, guards that never applied and types of the Laravel template.
- Front end: the `export` of three types that only their own file reads.
- Tests: the PHP tests of the access, the pages, the players and the imports that repeated a neighbour.
- Tests: the PHP tests of the courses, the computations and the factories that repeated a neighbour, and one case of the table shared with TypeScript.
- Tests: the React tests of the pages that repeated a neighbour, and the stubs and setup without effect.
- Tests: the React tests of the components, of `lib` and of the stylesheets that repeated a neighbour or compared a constant with itself.
- Pipeline and `verify-golf-handicaps` driver: unused types, exports, a field and default values, and test lines without effect.

## [0.5.0] - 2026-12-24

### Added

- Virtual match page (`/rounds/compare`): pick player rounds of one course and tees played on different days and see who would have won on net, without saving anything.
- Round page: suggests players who played the same course and tees within 7 days, with a link to the virtual match.
- Demo data: a solo round and a two-player round the next day on PAYNES VALLEY / Blue.
- Courses page: search by name, tees or place, without accents nor capitals, in the browser at each key; the number of courses found is announced.
- Courses page: the confirmed courses sort by « Difficulté » (default), « Récents », with the date of the latest round, or « Nom ».
- Courses page: the confirmed courses come ten per page, with « 1–10 sur 25 » between two arrows; the page follows the open course when its rank changes.
- `make pipeline IDEA="…"` or `CHANGE=<name>`: takes an OpenSpec change to a single pull request with a fresh Claude Code session per step (intake, proposal, unanimous council of three, one session per task section, conformity, code review, archive), bounded retries, resume after a stop, and local data restored at the end; see ADR 0017.
- `verify-golf-handicaps` agent skill, which replaces `browser-use` for the browser pass: launch, read-only diagnosis, driving by accessible role and name over CDP, evidence in `reports/captures/`, cleanup, and a feature map that a test compares with the pages of the application.
- `make data-save` and `make data-restore`: copy the development database and the photos under `reports/data-backup/`, then put them back, schema included, in a single transaction.
- Development dependencies `@ai-hero/sandcastle` (agent sessions), `@alibaba-group/open-code-review` (files and rules of the code review), `zod` (validation of their outputs) and `playwright-core` (driving the browser of `make browser`).
- Content added to an open page fades in from 6 px above in 250 ms: actions of an import once read, SGT lookup result, strokes blocks, player edit forms and the « Distances » block; status pills change colour in 300 ms.
- « Aucun joueur. » on the home and Players pages of an empty group, with an « Ajouter un joueur » link on the home page.

### Changed

- Rounds page: a « Comparer » link next to « Saisie manuelle ».
- Courses page: one folding row per course instead of a block, in two groups, « À régler » in amber then « Confirmés », under the average slope of the group. A row shows the slope, a bar from 55 to 155 with a mark at 113, the rating, the par and the number of rounds; its SGT course, proposal, fields and links open in place, one row at a time. The « · CONFIRMÉ » pill is gone.
- Courses page: one write at a time. While a rating is saved, removed or confirmed, or a lookup relaunched, the other rows open and fill but send nothing until the answer, so that a refusal is no longer lost; a refused row stays open with what was typed.
- A change taken through `make pipeline` gives one pull request, from proposal to archive; a change made by hand keeps two (agent guidelines, `ROADMAP.md`, ADR 0017).
- Scorecard of a round: players whose first five letters match are told apart as « JEA…F » and « JEA…P », and announced by their full name.
- Buttons shrink slightly while pressed, and the « imports à vérifier » row of the home page dims like the other list rows.
- Text links, buttons drawn as links (« Modifier », « Supprimer » of a round, « Se déconnecter », « Retirer la rating »), the cross of an alias, the « Distances » row, the rows of the players and the « Écart » / « Complet » control of the Strokes page dim while pressed, like the list rows; a disabled row does not.
- `make browser` hides the scrollbars and the `verify-golf-handicaps` driver emulates a phone below 768 px, so a phone page has the exact width asked for.
- Handicaps page: the STATS block comes with the page instead of after it, so the list of the rounds no longer drops by its height while it is read; the page makes one HTTP request less, and its offline copy keeps the statistics.
- « Hors ligne » is a floating pill above the tab bar, or above the save bar of the round editor, instead of a banner that pushed the page down by 51 px.
- The version line is 44 px high at every width, not only on phones.
- « Supprimer cet import ? » sheet: « Supprimer » comes before « Annuler », as in the sheet of a round.
- Round editor: the progress of « Enregistrer » shows above the button, in the row of the remaining problems, which come back once the saving is over.
- Hover effects apply to a mouse or a trackpad only, no longer to a touch screen that claims to hover.
- A double tap on a link, a button, a field or a box no longer zooms the page, and a long press no longer selects the text of a button, a box or a tab; pinch zoom and the selection of names, courses and scores stay.
- The fields of a player name, an alias, a course and its tees ask the keyboard of the phone neither to correct nor to underline the text.
- The confirmation sheet and its scrim close in 250 ms instead of 400 and 300, and the calendar of the round editor in 150 ms instead of 250; the calendar opens by its scale and opacity only, without the 8 px slide.
- Import tile: the background changes in 200 ms under the pointer, instead of 150.
- `make lint`, `make test-frontend` and `make duplicates` also cover `.sandcastle/`, and `make lint` the scripts of `.ai/skills/`.

### Fixed

- Rounds page: long or tied winners no longer cover the course nor leave the screen; the « 1ER NET » column is at most 100 px wide, a long name is cut with « … » and never its gross, and a course without spaces wraps.
- Negative playing handicap written with the typographic minus sign, « 70 − −2 », in the net leaderboard of a round and on the home page.
- Latest round of the home page: « 104 − 33 » stays on one line, and « pas encore d'index » wraps before a short name is cut.
- Players page: a long alias wraps inside its pill, and its remove button no longer leaves the screen.
- Strokes page: the index of every player stays on the screen when a name of the group is long; the name is cut with « … ».
- The course and tees fields of the round editor stop at 100 characters; a longer name was refused without a message.
- Courses page: the place of an SGT course, the name of a tee and a proposal wrap inside a word instead of leaving the screen, and « 77,1 / 155 » stays on one line.
- « Supprimer ce round ? » sheet: a course without spaces wraps instead of leaving the screen.
- Index computation page: a course on several lines keeps 8 px between its text and the rules of its row.
- Demonstration rounds drawn from a generator of their own: a Faker generator freed during the seeding no longer changes them, which made `make test-backend` fail from time to time.
- Accents, cedillas and commas of names cut in width are no longer clipped in height, on the home, Rounds, round, Handicaps, Strokes and round editor pages: « ÉLOÏS » no longer reads « ELOIS » on the scorecard.
- Import and pending photos whose image does not load keep an empty frame of the same size instead of the broken-image icon of the browser.
- Waiting messages and refusals appear in a place kept for them: adding, renaming or giving an alias to a player, entering a rating or the access code, sending or retrying a photo, deleting a round or an import, and saving a round no longer move the buttons, fields and rows around them.
- Review of an import: the state of the automatic saving has its own line, so the editor no longer goes down and up while typing.
- On a computer, the column keeps its place when the scrollbar comes and goes.
- Small links and buttons answer on 44 px without changing their drawing: the cross of an alias, « Modifier » of a player, the rating links, the links of a course, « Voir le round existant », the « Écart » / « Complet » control and the calendar arrows; the rows of aliases are 12 px apart so that two crosses never overlap.
- A player tab and « Enregistrer » of the round editor answer a press in 150 ms instead of 300; their colours still change in 300 ms.
- Calendar of the round editor: closed while it opens, it fades from its current state instead of jumping to full opacity first.
- Reduced motion: the confirmation sheet and its scrim are in place from the first image instead of the third.
- Handicaps page: the bars change colour in 300 ms with the player, instead of 600.
- Strokes page: the background of the cells changes on the `ease` curve of the design.
- Messages at the top of the screen come down by 16 px from the scale 0.96 in 400 ms and leave the same way, as the design asks, instead of sliding by 40 px and vanishing halfway through their exit.
- Home page: the players of « INDEX » are separated by the softer rule used between the rows of every other list.
- Offline, the « Hors ligne » pill gives the instant of the copy shown again, « · page du 30 oct. à 21:04 »: the copies of the tabs read in advance no longer erase it.

### Removed

- `ROADMAP.md`: the agent guidelines, the OpenSpec configuration and the prompts of `make pipeline` no longer read nor update it; its last version stays in the git history.
- `tw-animate-css` dependency, which only the calendar used, and the `data-open` and `data-closed` variants of `app.css`.

## [0.4.0] - 2026-10-31

### Added

- Service worker: visited pages readable offline. `public/sw.js`, written by hand, keeps the compiled assets and the latest copy of each page visited online with a session (network first), serves that copy without network, and keeps `/import` from the first online opening; see ADR 0016.
- « Hors ligne » banner under the top row while the device is offline, with the time of the copy shown (« Hors ligne · page du 30 oct. à 21:04 »); « Page indisponible hors ligne. » for a page never opened, and the `/offline.html` screen with an « Importer une carte » link when the app opens cold on such a page.
- Photos kept on the device offline and sent when the connection returns: every prepared photo goes through an IndexedDB queue, listed under « EN ATTENTE D'ENVOI » on the import screen with « Retirer », and sent one at a time, oldest first, on opening, on reconnection and after the passcode is typed again; « Photo non gardée sur le téléphone. Réessaie. » when the device cannot store the photo.
- Idempotent photo upload keyed by a device-drawn upload key: `POST /imports` requires `upload_key` (UUID, unique in the new `imports.upload_key` column), returns the existing import for a key already received, and answers a JSON request with `201 { "id" }` or `200 { "id" }`.
- `fake-indexeddb` development dependency, for the Vitest tests of the photo queue.

### Changed

- Navigation bar: the « Parcours » tab (`/courses`) replaces « Coups »; the strokes page stays at `/strokes`, opened from the « Coups à donner » link of the Handicaps page, with a « Handicaps » back link.
- Rounds page: the « Parcours » link next to the title is removed, the tab replaces it.
- Writes attempted offline (round entry, players, ratings, import correction) fail with « Hors ligne : rien n'a été envoyé. » and keep the form as typed.
- « Se déconnecter » also clears the pages kept on the device, as does any response that refuses the session; photos waiting to be sent stay on the device.
- `/sw.js` is served by Caddy with `Cache-Control: no-cache`.

## [0.3.0] - 2026-10-30

### Added

- `Server-Timing` header on every response: `app`, `db` and `db-count` of the request, without any query text or data.
- `make perf-probe URL=… RUNS=…` (`golf:perf-probe`): read-only measure of the pages and Inertia visits of a running instance, with the passcode read from `PERF_PASSCODE` or asked for, and a report in `reports/perf/`; method and reference measures in `docs/performance.md`.
- Prefetched section tabs and Importer button, and list links (rounds and imports) prefetched on hover and on touch, cache flushed after every write (successful non-GET visit or autosave).

### Changed

- `web` served by FrankenPHP worker mode through Laravel Octane (`laravel/octane`, `octane:frankenphp --max-requests=500`), see ADR 0015.

### Fixed

- Fonts downloaded twice, WOFF overriding the preloaded WOFF2: one latin WOFF2 per weight, five preloads, and metric-matched `Geist fallback` faces.
- `/favicon.ico` redirected to `/login` and opened a session: it is now a static file served by Caddy.

## [0.2.0] - 2026-10-29

### Added

- `/handicaps/calcul`: the « Comment l’index est calculé » page walks through the five steps of the index (adjusted score, differential, retained differentials, adjustment, index) with the rounds of the chosen player, the player's latest capped hole, their 20 latest rounds with the ones that count, then the provisional index and the courses without rating.

### Changed

- The folded « Comment l’index est calculé » explanation of the players, handicaps, courses and round pages is replaced by a link to `/handicaps/calcul`; from the handicaps page, the link keeps the chosen player.
- The demonstration base gives Manu a capped hole (8 on the par 3 of hole 2 at PAYNES VALLEY on 2026-09-10), so that `/handicaps/calcul` shows every step.
- `docs/deployment.md` records the first install on Dokploy: `APP_NAME` is required, the domain needs a deploy to take effect, Dokploy adds `dokploy-network` itself, Autodeploy stays off, and the login limiter sees the client IP behind Cloudflare.
- `ROADMAP.md` records the move from the Next.js app to the Laravel stack on `golf.emmanuelpaul.com` on 2026-10-29.
- On phones, the « Golf » row at the top of each page, login included, starts at the bottom of the safe area instead of 10 px below it (`max(54px, safe-top)`): as a home screen app on iPhone it sits at 59 px instead of 69 px.
- The side margins of the content are 16 px instead of 20 px on every page, login included, aligned with the floating tab bar.

## [0.1.0] - 2026-10-29

First release of the Laravel port of the golf handicap app. It takes over from the Next.js app with the same data and the same WHS computation, a redesigned interface, and a single Docker image deployed on Dokploy.

### Added

#### Access

- Shared passcode access: every page requires a session opened at `/login` with `APP_PASSCODE`. Only `/login`, `GET /api/version`, `/up` and the static files of `public/` stay open.
- Sessions last 90 days from the last request, are encrypted, and store an HMAC fingerprint of the passcode, never the passcode itself. Changing `APP_PASSCODE` signs out every device; "Se déconnecter" signs out this browser only.
- Login limiter: 10 attempts a minute per client IP, then "Trop d'essais. Réessaie dans une minute.".
- Writes without a session are rejected before they run: `401 { "error": "Session requise" }`, or a redirect to `/login` for an Inertia visit. The passcode check runs before the CSRF check, so a stale token gets 401, not 419.
- Security headers on every response, error pages included: `Strict-Transport-Security` over HTTPS, `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin`. Trusted proxies come from `TRUSTED_PROXIES`.

#### Players and rounds

- `/players`: every player with their aliases and current index. Add, rename, add or remove an alias; names are unique regardless of case.
- `/rounds`: every round from the latest, with its net winner and course. The round page shows the gross scores, the scorecard, the photo and the net leaderboard (gross, playing handicap, net, rank).
- Round editor at `/rounds/new` and `/rounds/{id}/edit`: course, tees, date, par, stroke index, distance, 1 to 4 players, computed OUT, IN and TOT, known-course prefill, and a duplicate round warning with "Enregistrer quand même".
- Coherence checks on every keystroke, replayed by the server before any write.
- Round photos are served only behind the session and deleted with their round.

#### Scorecard import by AI

- `/import`: a photo of a scorecard is re-encoded in the browser as a WebP of 3000 px at most, without EXIF or XMP, then read by a queued job through the Laravel AI SDK. The list follows each import live ("En attente", "Lecture en cours", "Prêt à vérifier", "Échec"), and the Importer button counts the imports to check.
- Correction screen `/imports/{id}`: the round editor beside the photo, the names read, the totals read checked against the holes ("Somme aller 36 ≠ OUT 38"), empty cells highlighted, and an autosave one second after the last change.
- Saving an import creates its round with the photo and learns the names read as aliases of their player.
- Monthly AI budget (`AI_MONTHLY_BUDGET_USD`, 5 USD by default), checked before every call. Every billed call is counted in `ai_usage`, and the app refuses to boot when `AI_MODEL` has no known price.

#### Handicaps

- WHS handicap index to the tenth: adjusted score (par + 4 per hole), differential from the course rating and slope, best differentials of the last 20 rounds with the WHS table and adjustments, capped at 54.0, provisional below 3 rounds.
- Index history of each player stored per round and recomputed in the same transaction as every round or rating change; `golf:recompute-stats` rebuilds it.
- Home dashboard: the index of each player with the change from their latest round, the latest round with its net winners, and the imports to review.
- Handicaps page: one player at a time with their index, the history of their rounds, the differentials that count drawn as bars, and a STATS block (average and best gross, pars or better, score distribution, average on par 3, 4 and 5).
- Match strokes page: the course handicap of 2 to 4 players on a known course, in « Écart » or « Complet » mode, with the strokes received on each hole.
- "Comment l’index est calculé" explanation on the round, players and courses pages.

#### Course ratings

- `/courses`: course rating and slope per course and tees, typed by hand or proposed by a lookup. A confirmed rating applies to every round of that course and tees; nothing changes before a confirmation.
- Lookup on Simulator Golf Tour, run by the worker only: it finds the course and its scorecard image, and the AI reads the "Slope/Rating" line under the shared monthly budget. Each course shows its status ("Proposition à confirmer", "Tee à choisir", "Introuvable sur SGT", "Confirmé"…) with the "Carte SGT" link and the actions "Confirmer", "Retenir", "Choisir" and "Relancer la recherche".
- `SGT_LOOKUP` switch (`on` by default): `off` ends every lookup in "Saisie manuelle" without any request to SGT.

#### Interface

- Dark scoreboard design: closed palette of tokens, self-hosted Geist and Geist Mono, one 390 px column at every width, floating tab bar with four sections and a round Importer button, bottom sheets for confirmations, pill toasts, and motion that stops under reduced motion.
- A colour per player, and score marks from the double circle of an eagle to the double square of a double bogey.
- Installable web app: manifest, home screen icons, dark `theme-color`, safe-area insets.
- Version line at the bottom of every page, linked to its GitHub release.

#### Migration from the Next.js app

- `golf:import-sqlite`: one-time strict import of the Next.js SQLite base and its photos, in one transaction. It refuses a non-empty base unless `--force` is confirmed, offers a `--dry-run`, recomputes the handicap history and cancels everything on any difference with Next.
- Cutover procedure in `docs/deployment.md` (« Bascule depuis Next »): the Laravel stack first runs on `golf2.emmanuelpaul.com` with an imported copy and `SGT_LOOKUP=off` while Next stays in production, then moves to the main domain.

#### Deployment

- Production image built by a multi-stage `Dockerfile`: FrankenPHP with PHP 8.5, compiled assets, `imagick`, photos up to 20 MB, non-root user, logs on stderr. The same image runs the web, the queue worker and the migrations.
- `docker-compose.yml` stack for Dokploy: PostgreSQL 18, a one-shot `migrate` service (migrations, `golf:initial-players`, `golf:recompute-stats`, `golf:queue-rating-lookups`), then `web` and `worker`, all with health checks.
- `backup` service: a PostgreSQL dump at startup then every 24 hours, kept 14 days.
- Worker heartbeat health check, 420 s job timeout and 450 s `retry_after`, so a job is never handed out twice.
- Logged query exceptions drop their bound values, so a session identifier never reaches the logs.
- `GET /api/version` returns the version and the commit of the running image.
- `docs/deployment.md`: installation, variables, deploying a version, worker health, backup and restore, rollback, closing every session.

#### Development

- Makefile as the single command interface, locally and in CI (`make help`): setup, containers, Vite, demo data (`make demo`, `make fresh`), OpenSpec, commitlint.
- `make check` runs Pint, Larastan level 8, jscpd, Pest in parallel on PostgreSQL, architecture tests and Vitest in one pass.
- GitHub Actions CI with an image smoke test, publication of the tested image to `ghcr.io/emmpaul/golf-handicaps-laravel`, workflow audit by zizmor and updates by Dependabot.
- Case tables shared by Pest and Vitest for the coherence checks and the course handicap.
- Demonstration data on an empty base: three players, 25 rounds on three courses with photos, imports and ratings in every state.
- `/release` skill, launched by the maintainer only; `version.txt` and this changelog are kept by hand.
- ADRs 0001 to 0014, `ARCHITECTURE.md`, `DESIGN.md` and the OpenSpec specs.

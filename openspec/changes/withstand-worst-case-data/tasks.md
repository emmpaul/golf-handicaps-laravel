# Tasks

Les classes citées sont celles de `design.md`. Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Carte de score : noms distincts (design D1)

- [ ] 1.1 Créer `resources/js/tests/worst-case.ts`, littéraux écrits à la main : les noms « Jean-François », « Jean-Philippe », « Jean-François Beauchemin-Lévesque », « Papadimitrakopoulos-Konstantinidis », « Maximilien Deschênes-Charbonneau de la Durantaye » et « Jo » ; les parcours « THE NATIONAL GOLF LINKS OF AMERICA - CHAMPIONSHIP COURSE » et « LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL » ; l'alias « PAPADIMITRAKOPOULOSKONSTANTINIDISVERYLONGHANDLE ». Preuve : les tests de 1.2 et 1.3 l'importent et `make lint` passe.
- [ ] 1.2 RED : `resources/js/lib/scorecard-names.test.ts`, attendus littéraux : Jean-François, Jean-Philippe, Manu → « JEA…F », « JEA…P », « MANU » ; Jean-François, Gab → « JEAN- », « GAB » ; Jean-François, Jean-Philippe, Jean-Paul → « JEA…F », « JEA…H », « JEA…A » ; Philippe, Philippe R → « PHILI », « PHI…R » ; Marie-Ève, Marie Claude → « MAR…È », « MAR…C » ; Papadimitrakopoulos-Konstantinidis, Jo → « PAPAD », « JO ». Mutations nommées : la règle appliquée à tous les noms ; la lettre comparée au premier nom du groupe seulement ; traits d'union et espaces gardés dans la comparaison. `make test-frontend FILES=resources/js/lib/scorecard-names.test.ts` échoue.
- [ ] 1.3 RED : dans `resources/js/tests/pages/rounds-show.test.tsx`, une carte de Jean-François, Jean-Philippe et Manu montre les en-têtes « Trou », « Par · idx », « JEA…F », « JEA…P », « MANU », et `getByRole('columnheader', { name: 'Jean-François' })` trouve la troisième colonne. Mutation nommée : `aria-label` retiré. Le test échoue.
- [ ] 1.4 GREEN : écrire `resources/js/lib/scorecard-names.ts` et l'appeler dans `components/rounds/round-scorecard.tsx` ; mettre à jour le commentaire du composant. Les tests de 1.2 et 1.3 passent, et les tests existants de `rounds-show.test.tsx` passent sans modification.
- [ ] 1.5 `DESIGN.md`, composant `rounds/round-scorecard` : une phrase sur la règle, avec « JEA…F ». `CHANGELOG.md`, `### Changed` : « Scorecard of a round: players whose first five letters match are told apart as « JEA…F » and « JEA…P », and announced by their full name. » Preuve : les deux lignes relues contre le delta `rounds`, `make check` vert.

## 2. Page Rounds et handicap négatif (design D2, D4)

- [ ] 2.1 RED : dans `resources/js/tests/pages/rounds-index.test.tsx`, avec les noms de `worst-case.ts`, attendre `grid-cols-[44px_minmax(0,1fr)_fit-content(100px)]` sur le lien, `min-w-0` sur la colonne « 1ER NET », `truncate` et `max-w-full` sur chacun des trois gagnants, le texte « Jo, Jean-Philippe, Jean-François Beauchemin-Lévesque », `truncate` sur le nom et `flex-none` sur « 104 », et `[overflow-wrap:anywhere]` sur le parcours. Mutations nommées : la colonne remise à `auto` ; `truncate` posé sur le nom et le brut ensemble. Le test échoue.
- [ ] 2.2 RED : dans `resources/js/components/rounds/net-leaderboard.test.tsx`, un joueur à 70 brut, handicap de jeu −2 et net 72 montre « 70 − −2 », les deux signes en U+2212. Dans `resources/js/tests/pages/home.test.tsx`, même attente sur la ligne du dernier round ; « 104 − 33 » porte `flex-none` et `whitespace-nowrap`, et « 131 · pas encore d'index » porte `shrink-999` sans `whitespace-nowrap`. Mutation nommée : le nombre écrit brut, « 70 − -2 ». Les tests échouent.
- [ ] 2.3 GREEN : modifier `pages/rounds/index.tsx`, exporter `grossLabel` de `net-leaderboard.tsx` et s'en servir dans `pages/home.tsx`. Les tests de 2.1 et 2.2 passent, et les tests existants des trois fichiers passent sans modification.
- [ ] 2.4 `CHANGELOG.md`, `### Fixed` : une ligne pour la page Rounds (long or tied winners no longer cover the course), une pour le signe moins du handicap négatif, une pour les lignes du dernier round de l'accueil. Preuve : relues contre les deltas `rounds` et `home-dashboard`, `make check` vert.

## 3. États vides et alias (design D5, D6)

- [ ] 3.1 RED : dans `home.test.tsx`, sans joueur ni round, la page montre « Aucun joueur. », un lien « Ajouter un joueur » vers `/players` portant `max-md:min-h-11`, et aucune liste « Index » ; avec le seul joueur Gab, ni le texte ni le lien. Dans `resources/js/tests/pages/players.test.tsx`, sans joueur, la page montre le champ « Nouveau joueur », « Ajouter » et « Aucun joueur. », sans liste « Joueurs » ; après `rerender` avec Alex, la liste remplace le texte. Mutation nommée : l'état vide affiché sans condition. Les tests échouent.
- [ ] 3.2 RED : dans `players.test.tsx`, la pastille de l'alias de 47 lettres de `worst-case.ts` porte `min-h-8` et `max-w-full` sans la classe `h-8` (`toHaveClass`, pas une recherche de texte), son texte `[overflow-wrap:anywhere]`, son bouton `flex-none`. Mutation nommée : `h-8` gardé. Le test échoue.
- [ ] 3.3 GREEN : modifier `pages/home.tsx` et `pages/players/index.tsx`. Les tests de 3.1 et 3.2 passent. Le test existant « alias pills of 32 px » cherche le texte `h-8`, que `min-h-8` contient : il passe toujours, mais lui faire attendre `min-h-8` par `toHaveClass`.
- [ ] 3.4 `CHANGELOG.md`, `### Added` : « « Aucun joueur. » on the home and Players pages of an empty group, with an « Ajouter un joueur » link on the home page. » ; `### Fixed` : la pastille d'un alias long. Dans la carte `.ai/skills/verify-golf-handicaps/features/`, `access.md` et `courses-and-players.md` : l'état d'un groupe vide, que `make demo` ne montre pas. Preuve : `make test-backend FILES=tests/Feature/VerificationMapTest.php` passe, `make check` vert.

## 4. Coups, éditeur, Parcours, feuille et calcul (design D3, D7, D8)

- [ ] 4.1 RED : dans `resources/js/tests/pages/strokes.test.tsx`, le groupe « Joueurs · 2 à 4 » porte `min-w-0`. Mutation nommée : la classe retirée. Le test échoue.
- [ ] 4.2 RED : dans `resources/js/components/round-editor/round-editor.test.tsx`, coller 120 caractères par `user-event` dans « Parcours », puis dans « Tees », en garde 100. Mutation nommée : `maxLength` posé sur un seul champ. Le test échoue.
- [ ] 4.3 Dans `tests/Feature/Rounds/RoundPagesTest.php`, un round aux tees de 100 caractères est enregistré. Le test passe d'emblée, parce que la limite existe ; mutation nommée : `max:99` dans `RoundCardShape`, à essayer puis à retirer.
- [ ] 4.4 RED : dans `resources/js/tests/pages/courses.test.tsx`, `[overflow-wrap:anywhere]` sur le lieu d'un candidat, le nom d'un tee et la proposition ; `whitespace-nowrap` sur « 77,1 / 155 » dans la ligne d'un tee et dans la proposition. Dans `resources/js/components/rounds/delete-round.test.tsx`, la même classe de césure sur la description de la feuille. Dans `resources/js/tests/pages/handicaps-computation.test.tsx`, `py-2` et `min-h-14` sur la rangée d'un round. Mutation nommée : chaque classe retirée. Les tests échouent.
- [ ] 4.5 GREEN : modifier `strokes-planner.tsx`, `round-editor.tsx`, `sgt-outcome.tsx`, `ui/alert-dialog.tsx` et `retained-step.tsx`. Les tests de 4.1, 4.2 et 4.4 passent, et les tests existants de ces fichiers passent sans modification.
- [ ] 4.6 `CHANGELOG.md`, `### Fixed` : une ligne par page corrigée, dont « The course and tees fields of the round editor stop at 100 characters; a longer name was refused without a message. » `DESIGN.md`, « Règles d'écran » : un alias, un parcours et un lieu passent à la ligne au lieu de se couper ; un nombre ne se coupe jamais. Preuve : relues contre les deltas, `make check` vert.

## 5. Vérification

- [ ] 5.1 Passe navigateur avec le skill `verify-golf-handicaps` : lancement, `make demo`, `make build`, session, captures sous `reports/captures/withstand-worst-case-data/`, nettoyage. À 390 puis 320 px, les pages de la démonstration : `/`, `/rounds`, la page du round du 17 octobre 2026, `/players`, `/strokes`, `/courses` et `/handicaps/calcul` gardent leurs noms courts sans « … », et `drive click` ouvre le round par le nom accessible que cite `rounds.md`. Lire la console de chaque page et noter le résultat dans le compte rendu.
- [ ] 5.2 Pires données, à 390 et 320 px, par un script jetable sous `reports/`, non versionné, sans écriture en base. Il rejoint le Chrome de `make browser` avec `playwright-core` (`connectOverCDP`, port `CDP_PORT`, 9333 par défaut), ouvre un onglet dans le contexte de `drive login`, contourne le service worker (`Network.setBypassServiceWorker` par une session CDP), et intercepte le document par `page.route` : `route.fetch()`, remplacer les props dans le JSON de `<script data-page>`, `route.fulfill()`. Valeurs : celles des scénarios des six deltas. La page ne défile jamais de côté, même cassée : mesurer le bord droit de chaque élément attendu par `getBoundingClientRect()`. Attendu, à relever dans le compte rendu :
    - `/rounds` : le gagnant finit à 304 px au plus sur un écran de 320, et le parcours finit avant le début de sa colonne ;
    - page du round : « JEA…F » et « JEA…P » avec `scrollWidth` égal à `clientWidth` ; feuille « Supprimer » avec `scrollWidth` égal à `clientWidth` ;
    - `/` : « Jo » non coupé, « 104 − 33 » sur une ligne, « 70 − −2 » ;
    - `/strokes` : chaque « Index … » finit à 304 px au plus sur 320 ;
    - `/players` : chaque croix d'alias finit à 304 px au plus sur 320 ;
    - `/courses` : lieu, « Retenir », « Choisir » et « Confirmer » dans l'écran, « 77,1 / 155 » sur une ligne ;
    - `/handicaps/calcul` : 8 px entre le texte d'une rangée et ses filets ;
    - `/` et `/players` sans joueur : « Aucun joueur. », et « Ajouter un joueur » ouvre `/players`.
- [ ] 5.3 Relire chaque scénario des six deltas et noter dans le compte rendu le test, la mesure ou la capture qui le prouve. Mettre à jour le statut de l'entrée 28 de `ROADMAP.md`. Preuve : aucun scénario sans preuve, `make check` vert.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert : dans la même pull request par `make pipeline`, dans une pull request séparée à la main.

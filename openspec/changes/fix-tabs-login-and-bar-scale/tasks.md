# Tasks

Un test visé se lance par `make test-frontend FILES=<chemin>`. Les chemins de code sont sous `resources/js/`. Chaque mutation nommée s'écrit dans le commentaire du test, s'essaie, puis se retire avant la suivante. Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, `### Fixed`, en anglais. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Page Handicaps : joueurs relus et échelle des barres (BUG-51 et BUG-32, design D1, D4)

- [x] 1.1 RED : dans `tests/pages/handicaps.test.tsx`, « reloads the history and the stats of the chosen player, keeping the page » attend `only: ['players', 'selectedPlayerId', 'history', 'scoringStats']`. Dans `tests/pages/handicaps-computation.test.tsx`, « reloads only selectedPlayerId and computation when a tab is chosen » attend `only: ['players', 'selectedPlayerId', 'computation']` et change de nom. Mutation : `players` retiré de chaque liste. Preuve : les deux tests échouent sur `players` absent.
- [x] 1.2 GREEN : ajouter `players` au `only` des deux pages. Preuves : 1.1 passe, et `make test-backend FILES=tests/Feature/Handicaps/HandicapsPageTest.php` passe sans modification, dont le compte de requêtes d'une relecture partielle.
- [x] 1.3 RED : dans `components/handicaps/differential-bars.test.tsx`, 25 rounds, 20,0 au plus récent, 10,0 aux autres, sauf un à 40,0. Hauteurs lues après l'animation (`waitFor`), en littéraux :
    - 40,0 au 22e plus récent, puis au 21e : 20 barres, la plus récente à `110px`, les 19 autres à `55px` ;
    - 40,0 au 20e : la plus ancienne à `110px`, la plus récente à `55px`, les 18 autres à `28px`.

  Mutations : le maximum pris sur `history` ; sur 21 rounds ; sur 19. Preuve : les deux premiers cas échouent, avec `55px` pour la plus récente ; le troisième passe déjà et garde la borne.
- [x] 1.4 GREEN : calculer `largest` sur `bars` selon D4, et corriger la docblock du composant (« du plus grand différentiel dessiné »). Preuves : 1.3 passe, chaque mutation fait rougir un cas, et les tests de hauteur de `handicaps.test.tsx` et `motion.test.tsx` passent sans modification.
- [x] 1.5 Documentation : `DESIGN.md`, ligne « Handicaps », l'échelle sur les barres dessinées ; `CHANGELOG.md`, deux lignes, l'en-tête du joueur (page de calcul comprise) et l'échelle. Preuve : les lignes sont dans le diff.
- [x] 1.6 `make format`, puis `make check` au vert. Commiter sous `fix(ui): keep the handicaps header and bars true to the rounds shown`. Preuve : `git status` est vide.

## 2. Fragment d'adresse ignoré (BUG-36, design D2)

- [x] 2.1 RED :
    - `tests/motion.test.tsx`, onglet Rounds touché sur `/rounds#x` : défilement vers le haut en `smooth`, aucune visite, événement annulé. Sur `/rounds/0190a6b2-7c3e-7000-8000-000000000001#x` : une visite, aucun défilement. Sur `http://localhost/rounds#x`, l'adresse que l'historique rend après un fragment tapé : défilement, aucune visite ;
    - même fichier, « page entrance » : de `/handicaps#x` à `/handicaps?joueur=<Manu>`, `main` garde l'opacité `1`. De même de `/rounds` à `http://localhost/rounds#x` ;
    - `components/app-nav.test.tsx`, « AppNav prefetch » : sur `/players#x`, les préchargements visent `/rounds`, `/handicaps`, `/courses` et `/import`, dans cet ordre ;
    - `lib/sections.test.ts` : `/rounds#x` et `http://localhost/rounds#x` sont dans Rounds, `/roundsx#y` dans aucune section.

  Mutations : `pagePath` qui coupe à `?` seul ; `pagePath` qui coupe à `?` et à `#` sans retirer l'origine ; `onOwnPage` remplacé par `current` (la sous-page ne s'ouvrirait plus). Preuve : l'onglet sur `/rounds#x`, les deux cas d'entrée de page, le préchargement et les cas `http://localhost/rounds#x` échouent ; la sous-page, `/rounds#x` et `/roundsx#y` dans `sections.test.ts` passent déjà et gardent la règle.
- [x] 2.2 GREEN : exporter de `lib/sections.ts` `pagePath`, qui rend `new URL(url, 'http://localhost').pathname` selon D2, et l'employer dans `inSection`, `nav-link.tsx`, `app-layout.tsx` et `page-top-row.tsx`, avec les docblocks d'`inSection`, de `NavLink` et d'`AppLayout`. Preuves : 2.1 passe, chaque mutation fait rougir un test, `components/page-top-row.test.tsx` et `layouts/app-layout.test.tsx` passent sans modification, et `grep -rnF "url.split(" resources/js --include='*.ts' --include='*.tsx'` ne rend que `offline-banner.tsx`.
- [x] 2.3 Documentation : `ARCHITECTURE.md`, ligne « Section courante », `pagePath` et ses emplois ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [x] 2.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): ignore the fragment when a tab looks for its own page`. Preuve : `git status` est vide.

## 3. Champ du code pendant l'attente (BUG-52, design D3)

- [ ] 3.1 RED : dans `tests/pages/login.test.tsx`, un test suit le même champ, resté le même élément, sur trois étapes : refus « Code incorrect » (`aria-invalid="true"`, `aria-describedby` égal à l'`id` de l'alerte), puis attente avec l'erreur gardée (« Connexion… », aucune alerte, ni `aria-invalid` ni `aria-describedby`), puis second refus (les deux attributs reviennent). Le compilateur React garde l'élément `<Form>` d'un `rerender` à l'autre : muter `formState` ne changerait rien à l'écran. Le formulaire simulé lit donc `errors` et `processing` dans un contexte React fourni par le test, avec `formState` par défaut, comme `PageShown` dans `components/app-nav.test.tsx`. Chaque étape est un `rerender` avec une nouvelle valeur du contexte. Mutations : `aria-invalid` lu sur `errors.passcode` ; `aria-describedby` lu sur `errors.passcode`. Preuve : à l'étape de l'attente, « Connexion… » est affiché et l'alerte absente, puis le test échoue sur `aria-invalid` encore à `true` ; les autres tests du fichier passent sans modification.
- [ ] 3.2 GREEN : corriger `pages/login.tsx` selon D3, avec sa docblock. Preuves : 3.1 passe, chaque mutation le fait rougir, et « shows « Code incorrect » in an alert tied to the invalid field » passe sans modification.
- [ ] 3.3 Documentation : `DESIGN.md`, ligne `FormStatus`, le champ de `/login` sans marque d'erreur pendant l'attente ; `CHANGELOG.md`, une ligne. Preuve : les lignes sont dans le diff.
- [ ] 3.4 `make format`, puis `make check` au vert. Commiter sous `fix(ui): drop the error marks of the passcode field while sending`. Preuve : `git status` est vide.

## 4. Vérification

- [ ] 4.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, `make data-save` d'abord, à 390 px, sur le jeu de démonstration. Ce que `drive` ne fait pas (retarder une réponse, lire une hauteur, compter les requêtes) passe par un script `playwright-core` jetable sous `reports/`, branché sur le Chrome de `make browser`, service worker contourné comme le dit `features/access.md`. Les rounds en plus s'écrivent par `artisan tinker` avec `CreateRound`, sur « BETHPAGE BLACK / Red », que le jeu de démonstration connaît déjà. À voir :
    - un joueur neuf avec 2 rounds, `/handicaps` ouvert sur Gab ; son troisième round écrit, puis son onglet touché : l'index, la tendance et l'absence de « PROVISOIRE » sont les mêmes qu'après un rechargement complet, et la première ligne de l'historique porte cet index sous « APRÈS ». De même sur `/handicaps/calcul` avec un quatrième round, pour l'index de l'étape 05 ;
    - le même joueur à 25 rounds, son plus grand différentiel au 22e plus récent : 20 barres, la plus haute à 110 px ;
    - `/rounds#x` ouvert depuis une autre page, défilé, onglet Rounds touché : retour en haut, aucune requête vers `/rounds`, adresse inchangée ;
    - `/rounds` ouvert, `#x` ajouté par `location.hash`, « précédent » puis « suivant » : l'onglet Rounds garde `aria-current` et son libellé, `main` reste à l'opacité 1 ; page défilée, onglet touché : retour en haut, aucune requête vers `/rounds` ;
    - `/login`, session fermée, un code faux, puis un second dont la réponse est retardée : pendant « Connexion… », ni `aria-invalid` ni `aria-describedby` sur le champ ; après, « Code incorrect » et les deux attributs.

  Preuves : captures dans `reports/captures/fix-tabs-login-and-bar-scale/`, relues, et la console de chaque étape.
- [ ] 4.2 Carte du skill, `.ai/skills/verify-golf-handicaps/features/` : dans `handicaps.md`, l'en-tête relu au changement d'onglet et l'échelle sur les 20 barres ; dans `access.md`, l'onglet touché sur une adresse avec fragment, à ouvrir depuis une autre page, le retour par l'historique sur un fragment tapé, et le champ pendant un second envoi. Preuve : chaque ligne décrit un état vu en 4.1.
- [ ] 4.3 Relire chaque scénario des trois deltas et nommer sa preuve, test ou capture. `make check` et `make openspec ARGS="validate --all --strict"` au vert. Commiter sous `docs: map the tab, login and bar checks for the browser pass`. Preuve : la liste des scénarios est dans le compte rendu, et `git status` est vide.

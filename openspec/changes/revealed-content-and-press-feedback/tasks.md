# Tasks

## 1. Préalables

- [x] 1.1 Relire proposal, design et le delta `visual-theme`. Dans `ROADMAP.md`, sous « Usage quotidien », ajouter l'entrée 26 `revealed-content-and-press-feedback` (dépend de la refonte visuelle, archivée ; en cours ; une phrase de résumé). Vérifier que le numéro 25 reste à `virtual-match`, que son entrée soit déjà là ou non.

## 2. Appui des boutons (design D4)

- [x] 2.1 RED : dans `resources/js/components/ui/controls.test.tsx`, attendre `active:not-disabled:not-aria-disabled:scale-[0.98]` sur un bouton par défaut et un bouton `sm`, et `active:not-disabled:not-aria-disabled:scale-92` sans la classe à 0,98 sur un bouton `icon`. Dans `resources/js/tests/pages/home.test.tsx`, attendre `active:opacity-60` et `transition-opacity` sur la rangée « imports à vérifier ». Dans `resources/js/components/round-editor/round-editor.test.tsx`, attendre l'appui à 0,98 et `transition-[scale]` sur « Ajouter une ligne ». Dans `resources/js/components/round-editor/date-field.test.tsx`, calendrier ouvert, attendre `active:not-disabled:not-aria-disabled:scale-92` sans la classe à 0,98 sur « Aller au mois précédent » et « Aller au mois suivant », et la classe à 0,98 sur « mardi 13 octobre 2026 ». Mutations nommées : la classe d'appui retirée de la base ; `not-aria-disabled` retiré ; la taille `icon` laissée à 0,98 ; une flèche du calendrier laissée à 0,98. `make test-frontend FILES="resources/js/components/ui/controls.test.tsx resources/js/tests/pages/home.test.tsx resources/js/components/round-editor/round-editor.test.tsx resources/js/components/round-editor/date-field.test.tsx"` échoue.
- [x] 2.2 GREEN : modifier `components/ui/button.tsx`, `button_previous` et `button_next` dans `components/ui/calendar.tsx`, « Ajouter une ligne » dans `components/round-editor/line-players.tsx` et `PendingImportsRow` dans `pages/home.tsx`. Les tests de 2.1 passent, et `editor-save-bar.test.tsx` passe sans modification.
- [x] 2.3 `DESIGN.md`, « Mouvement » : ajouter la ligne « Ajouts au design », avec l'appui des boutons (0,98 ; 0,92 à icône seule, flèches du calendrier comprises) et celui de la rangée des imports. `CHANGELOG.md`, `### Changed` : « Buttons shrink slightly while pressed, and the « imports à vérifier » row of the home page dims like the other list rows. » Relire les deux lignes contre le delta.

## 3. Pastille d'état (design D5)

- [x] 3.1 RED : dans `resources/js/tests/pages/import-index.test.tsx`, rendre un import `reading`, puis le même en `ready` par `rerender`. La pastille est le même nœud, dit « À VÉRIFIER », et porte `transition-[background-color,color]`, `duration-(--dur-swap)` et `ease-[ease]`. Mutation nommée : `transition-[color]` seul, qui laisse le fond changer d'un coup.
- [x] 3.2 GREEN : modifier `components/ui/badge.tsx`. Le test de 3.1 passe. Ajouter la pastille à la ligne « Ajouts au design » de `DESIGN.md`.

## 4. Utilitaire et hook du contenu révélé (design D1, D2)

- [x] 4.1 RED : `resources/js/tests/reveal.test.ts` lit `resources/css/app.css` et attend, en littéraux, le départ à `opacity: 0` et `translate: 0 -6px`, l'animation en `var(--dur-fade)` et `var(--ease-design)`, et sa place dans `@media (prefers-reduced-motion: no-preference)`. Mutations nommées : la requête média retirée ; 10 px au lieu de 6.
- [x] 4.2 RED : dans `resources/js/tests/motion.test.tsx`, `useChangedSinceMount` rend `false` au premier rendu et tant que la valeur ne change pas, `true` dès le rendu où elle change, et reste `true` quand elle revient à sa première valeur. Mutation nommée : comparer à la valeur du premier rendu à chaque fois, sans retenir le changement.
- [x] 4.3 GREEN : écrire l'utilitaire dans `app.css` et le hook dans `lib/motion.ts`. Les tests de 4.1 et 4.2 passent.
- [x] 4.4 `DESIGN.md`, « Ajouts au design » : le contenu révélé (valeurs, hauteur jamais animée, entrée seulement, rien à l'ouverture de la page). `CHANGELOG.md`, `### Added` : « Content added to an open page fades in from 6 px above in 250 ms: actions of an import once read, SGT lookup result, strokes blocks, player edit forms and the « Distances » block; status pills change colour in 300 ms. »

## 5. Imports et parcours (design D2)

- [x] 5.1 RED : dans `import-index.test.tsx`, un import qui passe de `reading` à `ready` par `rerender` montre ses actions dans un bloc portant `reveal` ; un import prêt dès l'ouverture n'a pas `reveal` ; une relecture sans changement garde le même nœud. Un import `queued` à l'ouverture montre sa corbeille dans un bloc sans `reveal` ; passé directement à `failed`, puis dans un autre test directement à `ready`, le même nœud de bloc porte `reveal` avec les actions du nouvel état, et « Budget IA du mois atteint » n'est dans aucun élément portant `reveal`. Un import `failed` à l'ouverture, repassé à `queued`, n'a pas `reveal` ; de nouveau `failed`, il le porte. Mutations nommées : `reveal` posé sans condition ; la valeur suivie « l'import a des actions » ; une `key` de bloc tirée de l'attente ; `reveal` gardé pendant l'attente.
- [x] 5.2 GREEN : modifier `ImportLine` dans `components/import/import-list.tsx`.
- [x] 5.3 RED : dans `resources/js/tests/pages/courses.test.tsx`, « BETHPAGE BLACK · Red » passe de `pending` à `proposed` : « SGT : Bethpage Black » et la proposition sont dans deux éléments portant `reveal`. Puis `confirmed` : la proposition est absente et le nœud du parcours SGT est le même qu'avant. Une ligne `proposed` dès l'ouverture n'a pas `reveal`. Mêmes attentes de `pending` à `choose_tee` et à `choose_course`, sur la liste des choix. De `pending` à `failed`, « SGT injoignable » n'est dans aucun élément portant `reveal`. Mutations nommées : le hook placé dans `SgtOutcome`, qui ne voit aucun changement ; `reveal` posé sur la note.
- [x] 5.4 GREEN : modifier `CourseRow` dans `pages/courses/index.tsx` et `components/courses/sgt-outcome.tsx`. Les tests existants des deux pages passent sans modification.

## 6. Coups, joueurs et distances (design D2, D3)

- [ ] 6.1 RED : dans `resources/js/tests/pages/strokes.test.tsx`, cocher Gab puis Manu montre deux blocs portant `reveal` ; cocher Tom garde les nœuds de Gab et de Manu ; passer en « Complet » garde les trois nœuds. Mutation nommée : une clé de bloc qui contient le mode.
- [ ] 6.2 RED : dans `resources/js/tests/pages/players.test.tsx`, « Modifier » sur Sean montre un panneau portant `reveal`, et « Fermer » le retire aussitôt.
- [ ] 6.3 RED : dans `resources/js/components/round-editor/distances-block.test.tsx`, un bloc replié à l'ouverture porte `open:details-content:reveal` ; un bloc ouvert dès l'ouverture par une distance invalide ne la porte pas, puis la porte une fois replié. Mutation nommée : la classe posée sans condition.
- [ ] 6.4 GREEN : modifier `strokes-planner.tsx`, `pages/players/index.tsx` et `distances-block.tsx`. Les tests de 6.1 à 6.3 et les tests existants de ces fichiers passent. Après `make build`, une recherche de `details-content` dans `public/build/assets/*.css` trouve la règle de `reveal`.

## 7. Vérification

- [ ] 7.1 Mettre à jour la carte `.ai/skills/verify-golf-handicaps/features/` :
    - `rounds.md` : citer le bloc « Distances », replié sous la grille de l'éditeur ; sous « Gotchas », dire que son `summary` ne se vise pas par rôle et nom ;
    - `scorecard-import.md`, `handicaps.md` et `courses-and-players.md` : sous « Gotchas », nommer le contenu de la page qui entre en 250 ms et dire qu'une capture de `drive` montre toujours l'état final ;
    - `access.md` : sous « Gotchas », dire que la rangée des imports à vérifier s'estompe pendant l'appui, et que `drive click` ne le montre pas : il relâche aussitôt.

  Preuve : `make test-backend FILES=tests/Feature/VerificationMapTest.php` passe et les cinq fichiers figurent dans le diff.
- [ ] 7.2 `make format`, puis `make check` au vert. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.
- [ ] 7.3 Passe navigateur, à 390 et 320 px. Le skill `verify-golf-handicaps` lance, ouvre la session, capture les états finaux et nettoie. `make demo` efface la base locale : seulement après `make data-save`, que le pipeline lance lui-même.

  L'appui et les entrées se mesurent par un script jetable sous `reports/`, non versionné, qui rejoint le même Chrome avec `playwright-core` (`connectOverCDP`, port `CDP_PORT`, 9333 par défaut) et reprend la page ouverte. Il règle lui-même la taille d'écran et `emulateMedia` : Chrome oublie ceux de `drive` dès que la commande se détache.
    - Appui : `mouse.down()` au centre du bouton, lire `getComputedStyle(bouton).scale` après 200 ms, puis `mouse.up()`. Attendu : 0,98 sur « Ajouter » de la page Joueurs ; 0,92 sur la corbeille d'un import et sur « Aller au mois précédent » du calendrier ; `none` sur cette flèche en janvier 2020 et sur « Ajouter » pendant que `page.route` retient son envoi. Sur la rangée des imports de l'accueil, lire l'opacité : 0,6.
    - Entrée : lire `opacity` et `translate` du bloc juste après le geste, puis 300 ms plus tard. Attendu : une opacité inférieure à 1, puis 1 et `none`. Le faire pour les blocs de la page Coups au deuxième joueur ; au troisième, où seul le nouveau bloc entre ; pour « Modifier » d'un joueur, puis d'un autre.
    - Bloc « Distances » : cliquer `summary` et lire `getComputedStyle(details, '::details-content')` à chacune de trois ouvertures, mêmes valeurs attendues.
    - Lecture échouée aussitôt, sans appel à l'IA : page Importer ouverte, lancer par `vendor/bin/sail artisan tinker --execute` la lecture de l'import en attente du jeu de démonstration, avec la clé d'IA vidée dans ce seul processus : `config(["ai.providers.anthropic.key" => null])`, puis `App\Jobs\ReadScorecardImport::dispatchSync($id)`. Attendre le bloc portant `reveal`, puis le lire deux fois comme ci-dessus.
    - Recherche terminée, sans appel à SGT : par `tinker`, passer la ligne « PAYNES VALLEY / Blue » à `pending` sans parcours SGT (`sgt_course_id`, `sgt_course_name` et `sgt_course_location` à `null`), ouvrir la page Parcours, rendre à la ligne ses valeurs de `DemoCourseRatingsSeeder`, puis lire de même le parcours SGT et la proposition.
    - Mouvement réduit (`reduce` émulé) : pour « Modifier » et « Distances », l'opacité vaut 1 et `translate` vaut `none` dès la première lecture.

  Noter les valeurs lues dans le compte rendu. Lire la console, ranger les captures dans `reports/captures/revealed-content-and-press-feedback/` et finir par le nettoyage du skill.
- [ ] 7.4 Relire chaque scénario du delta et noter, dans le compte rendu, le test, la mesure ou la capture qui le prouve. Y inscrire ce qui reste au mainteneur : le bloc « Distances » et l'appui sur un vrai iPhone. Mettre à jour l'entrée 26 de `ROADMAP.md`.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert : dans la même pull request par `make pipeline`, dans une pull request séparée à la main.

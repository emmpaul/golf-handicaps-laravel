# Tasks

## 1. Préalables

- [ ] 1.1 Relire proposal, design et le delta `visual-theme`. Dans `ROADMAP.md`, sous « Usage quotidien », ajouter l'entrée 26 `revealed-content-and-press-feedback` (dépend de la refonte visuelle, archivée ; en cours ; une phrase de résumé). Vérifier que le numéro 25 reste à `virtual-match`, que son entrée soit déjà là ou non.

## 2. Appui des boutons (design D4)

- [ ] 2.1 RED : dans `resources/js/components/ui/controls.test.tsx`, attendre `active:not-disabled:not-aria-disabled:scale-[0.98]` sur un bouton par défaut et un bouton `sm`, et `active:not-disabled:not-aria-disabled:scale-92` sans la classe à 0,98 sur un bouton `icon`. Dans `resources/js/tests/pages/home.test.tsx`, attendre `active:opacity-60` et `transition-opacity` sur la rangée « imports à vérifier ». Dans `resources/js/components/round-editor/round-editor.test.tsx`, attendre l'appui à 0,98 et `transition-[scale]` sur « Ajouter une ligne ». Mutations nommées : la classe d'appui retirée de la base ; `not-aria-disabled` retiré ; la taille `icon` laissée à 0,98. `make test-frontend FILES="resources/js/components/ui/controls.test.tsx resources/js/tests/pages/home.test.tsx resources/js/components/round-editor/round-editor.test.tsx"` échoue.
- [ ] 2.2 GREEN : modifier `components/ui/button.tsx`, « Ajouter une ligne » dans `components/round-editor/line-players.tsx` et `PendingImportsRow` dans `pages/home.tsx`. Les tests de 2.1 passent, et `editor-save-bar.test.tsx` passe sans modification.
- [ ] 2.3 `DESIGN.md`, « Mouvement » : ajouter la ligne « Ajouts au design », avec l'appui des boutons (0,98 ; 0,92 à icône seule) et celui de la rangée des imports. `CHANGELOG.md`, `### Changed` : « Buttons shrink slightly while pressed, and the « imports à vérifier » row of the home page dims like the other list rows. » Relire les deux lignes contre le delta.

## 3. Pastille d'état (design D5)

- [ ] 3.1 RED : dans `resources/js/tests/pages/import-index.test.tsx`, rendre un import `reading`, puis le même en `ready` par `rerender`. La pastille est le même nœud, dit « À VÉRIFIER », et porte `transition-[background-color,color]`, `duration-(--dur-swap)` et `ease-[ease]`. Mutation nommée : `transition-[color]` seul, qui laisse le fond changer d'un coup.
- [ ] 3.2 GREEN : modifier `components/ui/badge.tsx`. Le test de 3.1 passe. Ajouter la pastille à la ligne « Ajouts au design » de `DESIGN.md`.

## 4. Utilitaire et hook du contenu révélé (design D1, D2)

- [ ] 4.1 RED : `resources/js/tests/reveal.test.ts` lit `resources/css/app.css` et attend, en littéraux, le départ à `opacity: 0` et `translate: 0 -6px`, l'animation en `var(--dur-fade)` et `var(--ease-design)`, et sa place dans `@media (prefers-reduced-motion: no-preference)`. Mutations nommées : la requête média retirée ; 10 px au lieu de 6.
- [ ] 4.2 RED : dans `resources/js/tests/motion.test.tsx`, `useChangedSinceMount` rend `false` au premier rendu et tant que la valeur ne change pas, `true` dès le rendu où elle change, et reste `true` quand elle revient à sa première valeur. Mutation nommée : comparer à la valeur du premier rendu à chaque fois, sans retenir le changement.
- [ ] 4.3 GREEN : écrire l'utilitaire dans `app.css` et le hook dans `lib/motion.ts`. Les tests de 4.1 et 4.2 passent.
- [ ] 4.4 `DESIGN.md`, « Ajouts au design » : le contenu révélé (valeurs, hauteur jamais animée, entrée seulement, rien à l'ouverture de la page). `CHANGELOG.md`, `### Added` : « Content added to an open page fades in from 6 px above in 250 ms: actions of an import once read, SGT lookup result, strokes blocks, player edit forms and the « Distances » block; status pills change colour in 300 ms. »

## 5. Imports et parcours (design D2)

- [ ] 5.1 RED : dans `import-index.test.tsx`, un import qui passe de `reading` à `ready` par `rerender` montre ses actions dans un bloc portant `reveal` ; un import prêt dès l'ouverture n'a pas `reveal` ; une relecture sans changement garde le même nœud. Mutation nommée : `reveal` posé sans condition.
- [ ] 5.2 GREEN : modifier `ImportLine` dans `components/import/import-list.tsx`.
- [ ] 5.3 RED : dans `resources/js/tests/pages/courses.test.tsx`, « BETHPAGE BLACK · Red » passe de `pending` à `proposed` : « SGT : Bethpage Black » et la proposition sont dans deux éléments portant `reveal`. Puis `confirmed` : la proposition est absente et le nœud du parcours SGT est le même qu'avant. Une ligne `proposed` dès l'ouverture n'a pas `reveal`. Mêmes attentes de `pending` à `choose_tee` et à `choose_course`, sur la liste des choix. Mutation nommée : le hook placé dans `SgtOutcome`, qui ne voit aucun changement.
- [ ] 5.4 GREEN : modifier `CourseRow` dans `pages/courses/index.tsx` et `components/courses/sgt-outcome.tsx`. Les tests existants des deux pages passent sans modification.

## 6. Coups, joueurs et distances (design D2, D3)

- [ ] 6.1 RED : dans `resources/js/tests/pages/strokes.test.tsx`, cocher Gab puis Manu montre deux blocs portant `reveal` ; cocher Tom garde les nœuds de Gab et de Manu ; passer en « Complet » garde les trois nœuds. Mutation nommée : une clé de bloc qui contient le mode.
- [ ] 6.2 RED : dans `resources/js/tests/pages/players.test.tsx`, « Modifier » sur Sean montre un panneau portant `reveal`, et « Fermer » le retire aussitôt.
- [ ] 6.3 RED : dans `resources/js/components/round-editor/distances-block.test.tsx`, un bloc replié à l'ouverture porte `open:details-content:reveal` ; un bloc ouvert dès l'ouverture par une distance invalide ne la porte pas, puis la porte une fois replié. Mutation nommée : la classe posée sans condition.
- [ ] 6.4 GREEN : modifier `strokes-planner.tsx`, `pages/players/index.tsx` et `distances-block.tsx`. Les tests de 6.1 à 6.3 et les tests existants de ces fichiers passent. Après `make build`, une recherche de `details-content` dans `public/build/assets/*.css` trouve la règle de `reveal`.

## 7. Vérification

- [ ] 7.1 `make format`, puis `make check` au vert. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.
- [ ] 7.2 Passe navigateur : le skill `verify-golf-handicaps`, du lancement au nettoyage, à 390 et 320 px. `make demo` efface la base locale : seulement après `make data-save`, que le pipeline lance lui-même. Vérifier :
    - l'appui sur « Ajouter », sur la corbeille d'un import et sur un bouton désactivé ;
    - les blocs de la page Coups au deuxième, puis au troisième joueur ;
    - « Modifier » d'un joueur, puis d'un autre ;
    - le bloc « Distances » ouvert trois fois de suite ;
    - un import dont la lecture se termine, et une recherche SGT, si une clé d'IA et le réseau le permettent ; sinon, le dire dans le compte rendu ;
    - les mêmes gestes avec `prefers-reduced-motion: reduce` émulé.

  Lire la console, ranger les captures dans `reports/captures/revealed-content-and-press-feedback/` et finir par `make dev-stop`.
- [ ] 7.3 Relire chaque scénario du delta et noter, dans le compte rendu, le test ou la capture qui le prouve. Y inscrire ce qui reste au mainteneur : le bloc « Distances » et l'appui sur un vrai iPhone. Mettre à jour l'entrée 26 de `ROADMAP.md`.

## Workflow follow-up

- Archiver le changement une fois les critères d'acceptation vérifiés et `make check` vert : dans la même pull request par `make pipeline`, dans une pull request séparée à la main.

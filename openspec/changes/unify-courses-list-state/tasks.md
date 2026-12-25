# Tasks

Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les tests visés se lancent par `make test-frontend FILES=<chemin>`. Une mutation s'essaie seule et se retire avant la suivante.

- Module : `resources/js/components/courses/list-state.ts` et `list-state.test.ts`, à côté.
- Page : `resources/js/pages/courses/index.tsx`.
- Tests de la page : `resources/js/tests/pages/courses.test.tsx`.

## 1. L'état de la liste dans son module (design D1 à D4, D6)

- [ ] 1.1 Créer `resources/js/tests/courses.ts` et y déplacer, depuis les tests de la page, la fabrique `course` et les parcours dont 1.2 a besoin : `bethpage`, `notFound`, `paynesProposed`, `paynesConfirmed`, `numbered`, `paynesLatest`, `twentyFive`, avec les constantes dont ils dépendent. Preuve : les tests de la page donnent 96 cas verts, et leur diff ne montre que des déclarations déplacées et des imports.
- [ ] 1.2 RED : écrire `list-state.test.ts`, sans rendu, sur `openList`, `listReducer` et `listView`. Valeurs attendues en littéraux, mutations nommées dans le commentaire de tête. La liste `[bethpage, notFound, ...numbered, paynesLatest]` compte 25 parcours confirmés ; sous « Difficulté », BETHPAGE BLACK (144) vient avant PAYNES VALLEY (130).
    - Les onze lignes du tableau de D5, avec ses valeurs.
    - Page suivie : Bethpage ouvert, corrigé à 100 et accepté donne la page 3, « COURSE 04 » à « COURSE 01 » puis « BETHPAGE BLACK », encore ouvert, sans focus demandé (mutation : la page seulement bornée).
    - Ligne retenue : Bethpage refusé, PAYNES VALLEY ouvert puis corrigé à 100 donne la page 3 avec Bethpage en tête, en plus des cinq. Refermé, Bethpage quitte la page, qui reste 3, et le focus est demandé sur le titre (mutation : `held` ignorée par la vue).
    - Attente : `toggle` de la ligne en attente rend le même état ; une autre ligne s'ouvre à côté (mutation : la garde retirée).
    - Issues, après l'ouverture de PAYNES VALLEY pendant l'écriture de Bethpage : `accepted` laisse PAYNES VALLEY seule ouverte et demande le titre ; `refused` et `unanswered` laissent les deux, sans focus ; `left` rend le même état (mutations : toute issue retire la ligne de `held` ; `left` traité comme les autres).
    - Demande de focus : après `turn`, un `receive` des mêmes parcours garde le même objet `focus`, comparé par `toBe` ; un second `turn` en donne un autre.

  Preuve : le fichier échoue, parce que le module n'existe pas.
- [ ] 1.3 GREEN : écrire `list-state.ts` selon D1 et D3, puis y brancher la page selon D2 et D4. Le commentaire de `CoursesIndex` dit ce que la page garde et renvoie au module pour les règles. Preuves :
    - `list-state.test.ts` passe ;
    - les 96 cas des tests de la page passent sans modification depuis 1.1 ;
    - `grep -nE 'useState|answered|closed\.current|turned|setHeld|setPage' resources/js/pages/courses/index.tsx` ne rend rien ;
    - `git diff --stat main -- resources/js/lib resources/js/components/courses` ne montre que les deux fichiers du module.
- [ ] 1.4 Documentation. Preuve : `grep -n 'list-state' ARCHITECTURE.md DESIGN.md` montre les deux passages, et la ligne du changelog est dans le diff.
    - `ARCHITECTURE.md`, « Index et ratings », après « Actions de la page Parcours » : une ligne sur `list-state.ts` (parcours reçus, recherche, tri, page, lignes ouvertes et retenues, demande de focus ; testé sans rendu ; `useSingleWrite` garde l'écriture en cours ; `lib/courses.ts` garde les fonctions pures).
    - `DESIGN.md`, « Parcours » de la liste des composants : `courses/list-state` tient l'état de la liste, la page dessine, envoie et applique le focus.
    - `CHANGELOG.md`, sous `## [Unreleased]`, `### Changed` : « Courses page: the rules of the list (open rows, search, sort, pages, focus) live in one module tested without a render; nothing changes on screen. »
- [ ] 1.5 `make format`, puis `make check` au vert. Commiter sous `refactor(ui): gather the state of the courses list in one module`. Preuve : `git status` est vide.

## 2. Les règles testées une seule fois (design D5)

- [ ] 2.1 Essayer dans `list-state.ts` les mutations suivantes et noter le test de `list-state.test.ts` que chacune fait rougir. Preuve : la liste mutation → test rouge est dans le compte rendu, et `git diff` ne garde aucune trace dans le module.
    - une ligne `open` disparue n'est plus oubliée ; de même pour `held` ;
    - `search`, puis `sort`, ne revient plus à la page 1 ;
    - `search`, `sort`, puis `turn` ne referme plus les lignes ;
    - la page n'est plus suivie, puis n'est plus bornée ;
    - « À régler » coupé par pages, puis trié comme « Confirmés » ;
    - une ligne refermée par sa réponse n'est plus cherchée à l'écran, seulement parmi les lignes ouvertes ;
    - le titre est demandé à chaque ligne refermée.
- [ ] 2.2 Retirer des tests de la page les onze tests du tableau de D5, et eux seuls. Dans les commentaires de tête, retirer les mutations que seuls ces tests attrapaient et renvoyer à `list-state.test.ts`. Retirer les aides devenues inutiles. Preuves : les tests de la page donnent 81 cas verts ; `git diff` ne change aucune assertion des tests qui restent.
- [ ] 2.3 Vérifier que les tests qui restent gardent le branchement de la page. Dans la page, une mutation à la fois : `receive` jamais envoyé ; `settle` toujours envoyé avec `accepted` ; l'effet du focus retiré ; la garde sur `document.activeElement` retirée. Preuve : chacune fait rougir au moins un cas des tests de la page, nommé dans le compte rendu.
- [ ] 2.4 `make format`, puis `make check` au vert. Commiter sous `test(ui): test the rules of the courses list without a render`. Preuve : `git status` est vide.

## 3. Vérification

- [ ] 3.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, à 390 px, sur le jeu de démonstration. Preuves : captures relues sous `reports/captures/unify-courses-list-state/`, et la console de chaque étape au compte rendu.
    - Les commandes `/courses` de `features/courses-and-players.md`, telles quelles, donnent les états écrits dans cette carte.
    - Juste après « Confirmer 72,9 / 131 pour PAYNES VALLEY / Blue », le parcours est dans « Confirmés », refermé, et `document.activeElement` est le titre « Parcours ». C'est la preuve de l'ordre décrit en D3, avec la vraie bibliothèque.
    - Slope 160 enregistré sur « BETHPAGE BLACK · Red », puis une ligne de « À régler » ouverte : les deux lignes sont ouvertes, avec « 160 » et « Slope entre 55 et 155 ». Un tri referme tout.
- [ ] 3.2 Pagination, que la démonstration ne montre pas : un script jetable sous `reports/`, non versionné et sans écriture en base, avec `playwright-core` sur le Chrome de `make browser`, remplace les props de `/courses` par 25 parcours confirmés. « Page suivante » deux fois donne « 21–25 sur 25 », le focus sur « Confirmés » et ce titre en haut de l'écran ; une lettre dans la recherche ramène à la première page. À jouer pendant la passe de 3.1, avant le nettoyage. Preuve : capture et valeurs lues au compte rendu.
- [ ] 3.3 Relire les huit exigences que cite la proposition et nommer, pour chacun de leurs scénarios, le test ou la capture qui le prouve. La carte `features/courses-and-players.md` ne change pas, puisque la page montre la même chose. Preuve : la liste est au compte rendu, sans scénario oublié.
- [ ] 3.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert sur le dernier état. Commiter les cases cochées sous `docs(openspec): tick the verification of the courses list state`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement après `make check` au vert. Il n'a pas de delta : aucune spec principale ne change.
- Fermer l'issue GitHub 80 par la pull request.

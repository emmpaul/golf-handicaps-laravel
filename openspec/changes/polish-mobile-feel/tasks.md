# Tasks

Une section par skill, dans l'ordre demandé (design D1). Chaque section finit par `make format`, `make check` au vert et un commit : la suivante ne commence pas avant. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle. Les scripts de mesure restent sous `reports/`, non versionnés, et bloquent toute écriture dans la page (design D11).

## 1. `break-ui` : noms entiers, photo introuvable (design D2)

- [ ] 1.1 `ROADMAP.md`, « Usage quotidien » : entrée 29 `polish-mobile-feel`, dépend de 26 et 28 (archivées), en cours, une phrase de résumé. Preuve : le numéro 25 reste réservé à `virtual-match`.
- [ ] 1.2 Relire le skill `break-ui` et rejouer ses pires données à 390 et 320 px par les props de la réponse : ajouter à `resources/js/tests/worst-case.ts` les noms « Éloïse », « Zoé » et « Françoise ». Preuve : captures « avant » de l'accueil, de Rounds, d'un round, de Handicaps, de Coups et de l'éditeur, où l'accent ou la cédille manque.
- [ ] 1.3 RED : `resources/js/tests/touch-styles.test.ts` lit `app.css` et attend `truncate-x` avec `overflow-x: clip`, `overflow-y: visible`, `text-overflow: ellipsis` et `white-space: nowrap`, et aucune classe `truncate` seule dans les `.tsx` hors tests. Mutations nommées : `overflow: hidden` ; un `truncate` laissé dans `score-grid.tsx`. Le test échoue.
- [ ] 1.4 GREEN : écrire l'utilitaire, remplacer les dix `truncate`, retirer `-mb-0.5 pb-0.5` de `pages/rounds/index.tsx`. Adapter les attentes `truncate` de `rounds-index.test.tsx`, `rounds-show.test.tsx` et `handicaps.test.tsx` à `truncate-x`, sans autre changement. Les tests passent.
- [ ] 1.5 RED puis GREEN : dans `import-index.test.tsx` et `pending-photos.test.tsx`, `fireEvent.error` sur la miniature la masque (`hidden`), garde son cadre et laisse « À VÉRIFIER » et « Vérifier » ; après une relecture de la liste, elle reste masquée. Mutation nommée : le cadre retiré avec l'image. Modifier `import-list.tsx` et `pending-photos.tsx`.
- [ ] 1.6 Après `make build`, refaire les captures de 1.2 : accents, cédilles et virgule de « Gab, Manu » entiers, « … » toujours là sur un nom long à 320 px, rien hors de l'écran. `DESIGN.md`, « Règles d'écran » : `truncate-x` pour tout nom coupé. `CHANGELOG.md`, `### Fixed` : une ligne pour les noms, une pour la photo. Preuve : captures relues, `make check` vert, commit.

## 2. `fix-layout-shift` : rien ne bouge sans geste (design D3 à D6)

- [ ] 2.1 Relire le skill, écrire le script de mesure et l'exécuter « avant » : Slow 4G, cache coupé, 390 et 1440 px, chaque page puis chaque scénario du delta `loading-feedback`. Relever `y` des éléments nommés au repos, pendant l'attente et au refus. Preuve : les mesures du tableau de `design.md` se retrouvent, et les quatre cas lus dans le code ont la leur.
- [ ] 2.2 RED : dans `tests/Feature/Handicaps/HandicapsPageTest.php`, « the stats of the selected player come with the page » attend `scoringStats` dès la première réponse (Manu : 18 trous, meilleur brut 88 ; Sean : `null`) ; la page fait 5 requêtes pour 10 comme pour 30 rounds ; la relecture de la seule prop `scoringStats` (`reloadOnly`) en fait 3. Mutations nommées : `Inertia::defer` remis ; la prop calculée sans fermeture. `make test-backend FILES=tests/Feature/Handicaps/HandicapsPageTest.php` échoue.
- [ ] 2.3 GREEN : modifier `HandicapController::index`, puis les types et commentaires de `pages/handicaps/index.tsx` et `scoring-stats.tsx`. Les tests backend et `handicaps.test.tsx` passent.
- [ ] 2.4 RED : `resources/js/components/form-status.test.tsx` : au repos, le bloc porte `min-h-6` et une région `role="status"` vide ; en attente, le libellé et aucun refus ; au refus, `role="alert"` avec l'`id` donné. Mutations nommées : `min-h-6` retiré ; le refus gardé pendant l'attente ; `Pending` monté seulement en attente. Le test échoue.
- [ ] 2.5 RED : dans les tests de `login`, `players`, `courses`, `import-index`, `round-editor`, `delete-round` et `editor-save-bar`, l'attente et le refus sont dans le bloc réservé, présent au repos ; dans les deux feuilles, l'ordre est texte, attente, « Supprimer », « Annuler » ; dans la barre d'enregistrement, l'attente précède le bouton. Mutation nommée : l'attente remise après les boutons. Les tests échouent.
- [ ] 2.6 GREEN : écrire `components/form-status.tsx` et l'employer aux endroits du tableau de D4, en retirant la marge remplacée ; déplacer `Pending` dans `editor-save-bar.tsx`. Les tests de 2.4 et 2.5 passent.
- [ ] 2.7 RED puis GREEN : dans `offline-banner.test.tsx` et `app-layout.test.tsx`, le bandeau visible est hors de `main`, porte `fixed` et `pointer-events-none`, et son bas diffère entre `chrome="nav"` et `chrome="editor"` ; la région reste montée et vide en ligne. Mutations nommées : le bandeau dans `main` ; la même hauteur dans l'éditeur. Réécrire le test « mounts the offline banner in main », que la spec contredit désormais. Modifier `offline-banner.tsx` et `app-layout.tsx`.
- [ ] 2.8 RED puis GREEN : `touch-styles.test.ts` attend `scrollbar-gutter: stable` sur `html` dans `base.css`.
- [ ] 2.9 Relancer le script de 2.1 sans le modifier, après `make build` : chaque élément nommé garde son `y` à 0,5 px près, le CLS de `/handicaps` ne compte plus que ses barres, la pilule tient à 320 px. Mesurer la colonne dans un Chrome sans `--hide-scrollbars`, sur un port à part, fermé ensuite. `DESIGN.md` (« Composants », « Hors ligne »), `CHANGELOG.md` (`### Changed` et `### Fixed`) et la carte du skill (`handicaps.md`, `access.md`). Preuve : tableau avant/après dans le compte rendu, `make check` vert, commit.

## 3. `mobile-native` : zones de toucher et gestes (design D7, D8)

- [ ] 3.1 Relire le skill et relever « avant » la hauteur de toucher de chaque lien et bouton des dix pages, « Modifier » ouvert. Preuve : la liste de `design.md` se retrouve, plus les écarts nouveaux.
- [ ] 3.2 RED : `touch-styles.test.ts` attend, en littéraux, l'utilitaire `touch-target` (44 px dans les deux sens), `touch-action: manipulation`, `user-select: none` sur les seuls contrôles de D8, et la variante `hover` à deux conditions. Mutations nommées : `touch-action: none` ; `user-select: none` sur `a` ou `body` ; `(pointer: fine)` retiré. Le test échoue.
- [ ] 3.3 RED : `touch-target` sur la croix d'un alias, « Modifier », les deux liens de rating et les liens de Parcours ; `gap-y-3` sur les alias, `gap-y-1` sur les liens d'un parcours ; la pastille d'un alias garde `min-h-8`. `autocorrect="off"` et `spellcheck="false"` sur « Nouveau joueur », le nom et l'alias d'un joueur, « Nom du nouveau joueur de la ligne 1 », « Parcours » et « Tees », mais pas sur le code d'accès. Les tests des pages échouent.
- [ ] 3.4 GREEN : modifier `app.css`, `base.css`, `lib/utils.ts` et les composants. Les tests de 3.2 et 3.3 passent.
- [ ] 3.5 Après `make build`, mesurer par `document.elementFromPoint` : 18 px au-dessus du centre d'une croix d'alias, 20 px sous « Modifier » et sous chaque lien de rating, l'élément visé répond ; entre deux croix superposées à 320 px, une seule répond. `DESIGN.md` (« Cadre et mesures »), `CHANGELOG.md`, et dans `ROADMAP.md` ce qui demande un vrai iPhone : double toucher, appui long, correction du clavier, survol de la tuile. Preuve : mesures dans le compte rendu, `make check` vert, commit.

## 4. `review-animations` : écarts et fermetures (design D9)

- [ ] 4.1 Lire `SKILL.md` et `STANDARDS.md` du skill, et dresser son tableau Before / After / Why sur tout le mouvement de l'application. Marquer « gardé, décision du mainteneur » les entrées de la maquette et le toast. Preuve : le tableau est dans le compte rendu, sans autre écart ouvert.
- [ ] 4.2 RED : dans `handicaps.test.tsx`, `editor-save-bar.test.tsx` et `import-index.test.tsx`, `scale` prend `--dur-press` et les couleurs `--dur-swap`, ou 200 ms pour le fond de la tuile. Dans `alert-dialog.test.tsx`, la feuille et le voile portent `data-ending-style:duration-(--dur-fade)`. Dans `date-field.test.tsx`, le calendrier porte `data-starting-style:scale-95`, `data-ending-style:duration-(--dur-press)` et aucune classe `animate-in` ou `animate-out`. Mutation nommée : une seule durée pour toutes les propriétés. Les tests échouent.
- [ ] 4.3 GREEN : modifier `player-tabs.tsx`, `editor-save-bar.tsx`, `import-tile.tsx`, `ui/alert-dialog.tsx` et `ui/popover.tsx`. Les tests de 4.2 passent.
- [ ] 4.4 Après `make build`, lire dans le navigateur les durées calculées, puis l'opacité du calendrier fermé 100 ms après son ouverture : elle descend sans passer par 1. Sous mouvement réduit, feuille et calendrier sont en place dès la première image. `DESIGN.md`, « Mouvement », et `CHANGELOG.md`, `### Changed` et `### Fixed`. Preuve : valeurs lues dans le compte rendu, `make check` vert, commit.

## 5. `emil-design-eng` : tout répond à l'appui (design D10)

- [ ] 5.1 Passer la liste de contrôle du skill sur chaque page et relever ce qui se touche sans répondre. Preuve : la liste contient au moins les éléments cités par « Appui sur les boutons ».
- [ ] 5.2 RED : `touch-styles.test.ts` attend `press-dim` (opacité 0,6, `--dur-press`, rien si désactivé). Les tests des pages l'attendent sur « Golf », le lien de retour, « Se déconnecter », « Coups à donner », « Saisie manuelle », « Comment l'index est calculé », « Modifier », « Supprimer », la croix d'un alias, « Retirer la rating », « Distances », les deux positions du mode et la ligne de Gab de la page Coups, mais pas sur celle d'un joueur sans index. Mutations nommées : `press-dim` posé sans condition sur la ligne ; la classe retirée de `TITLE_LINK`. Les tests échouent.
- [ ] 5.3 GREEN : écrire l'utilitaire et le poser. Les tests de 5.2 passent, ceux de l'appui des boutons passent sans modification.
- [ ] 5.4 Après `make build`, lire l'opacité 200 ms après `mouse.down()` sur un lien de retour, « Modifier », une ligne de Coups active et une désactivée : 0,6, 0,6, 0,6 et sa valeur de repos. `DESIGN.md`, « Ajouts au design », et `CHANGELOG.md`, `### Changed`. Preuve : valeurs dans le compte rendu, `make check` vert, commit.

## 6. Vérification d'ensemble

- [ ] 6.1 Passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, `make data-save` avant `make demo` : les dix pages à 390 puis 320 px, console lue, captures sous `reports/captures/polish-mobile-feel/`. Relancer le script de la section 2 : les sections 3 à 5 n'ont ramené aucun décalage.
- [ ] 6.2 Relire chaque scénario des six deltas et noter dans le compte rendu le test, la mesure ou la capture qui le prouve, ou « vrai iPhone » pour les gestes du système. Mettre à jour le statut de l'entrée 29 de `ROADMAP.md`. Preuve : aucun scénario sans preuve ni renvoi, `make check` vert.

## Workflow follow-up

- Archiver le changement dans une pull request séparée, une fois les critères d'acceptation vérifiés et `make check` vert.

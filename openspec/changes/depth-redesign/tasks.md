# Tasks

Avant de commencer : relire `proposal.md`, `design.md` (D1 à D9, R1 à R6) et les huit deltas de specs. Chaque test nomme dans un commentaire la mutation qui le rend rouge ; elle est appliquée, vue rouge, puis retirée. Les valeurs attendues sont des littéraux de la spec et des tableaux D1, D2 et D6 de `design.md`, jamais lues dans `tokens.css` ni calculées par le code testé. Un commit par groupe de tâches, un par écran pour les groupes 6 et 7.

## 1. Préalables

- [ ] 1.1 Vérifier l'état de `virtual-match` (`make openspec ARGS="list"`, `git log main --oneline -- resources/js/pages/rounds/compare.tsx`) : fusionné ou non, le noter en tête de ce fichier pour la tâche 7.4 ; vérifier que la branche part de `main` à jour
- [ ] 1.2 Ajouter l'entrée 26 `depth-redesign` à `ROADMAP.md`, sous « Usage quotidien », sans dépendance, avec le lien vers ce changement ; vérifier `make lint` vert sur le Markdown
- [ ] 1.3 Captures « avant » (D9) sur `main` : `make up`, `make demo`, `make dev`, `make browser` ; pleine page à 390 px et 320 px de l'accueil, Rounds, d'un round, de l'éditeur (nouveau round), de la vérification d'un import, Importer, Handicaps, Calcul de l'index, Coups, Joueurs, Parcours et connexion, rangées dans `reports/captures/depth-redesign/before/` ; vérifier 24 fichiers PNG (`ls | wc -l`) ; `make dev-stop`

## 2. Tokens et contraste

- [ ] 2.1 Mettre à jour `resources/js/tests/theme-tokens.test.ts` aux littéraux de D1 et D2 : surfaces `0.185 0.007 260`, `0.215 0.007 260`, `0.245 0.008 260`, `0.275 0.008 260` ; filets `0.24 0.007 260`, `0.29 0.008 260`, `0.35 0.01 260` ; `bar` `0.33 0.008 260` ; `bg` inchangé `0.13 0.005 260` ; le voir rouge ; mutations nommées : `--color-surface-4` absent, `--color-rule-strong` à `0.29 0.008 260`, `--color-bg` changé ; réécrire les tokens de couleur de `tokens.css` ; vérifier `make test-frontend` vert pour ce fichier
- [ ] 2.2 Mettre à jour `resources/js/tests/theme-contrast.test.ts` (D6) : hex littéraux `#111316`, `#181A1D`, `#1E2124`, `#25282C`, `#1D1F23`, `#292B2F`, `#373B40`, `#33353A`, `input` `#373B40` ; paires de texte ajoutées (`ink` et `ink-2` sur `surface-4`, `accent`, `signal`, `info`, `ok` sur `surface-1`) ; scénario de la spec `ink-2` à 6,98, 5,63 et 5,15 ; exceptions littérales `input/color-surface-1 < 3 at 1.65`, `color-ink-4/color-surface-1 < 3 at 2.02`, `destructive-foreground/destructive < 4.5 at 2.88` ; hors des paires `color-ink-3`, `color-ink-4`, `color-bar`, `color-rule-soft`, `color-rule` ; le voir rouge ; mutations nommées : `--color-surface-4` à `0.45 0.008 260` (paire `ink-2` sous 4,5), exception de contour mesurée sur `bg`, `color-rule` retiré de la liste hors des paires ; passer `--input` sur `var(--color-rule-strong)` et `--muted` sur `var(--color-surface-2)` dans `app.css` (D7) ; vérifier vert

## 3. Ombres

- [ ] 3.1 Étendre `theme-tokens.test.ts` aux trois ombres littérales de D2 (`--shadow-card`, `--shadow-float`, `--shadow-overlay`) ; le voir rouge ; mutations nommées : liseré `inset` retiré de `--shadow-card`, `--shadow-overlay` absent ; écrire les trois tokens ; vérifier vert
- [ ] 3.2 Étendre `resources/js/lib/utils.test.ts` : `cn('shadow-card', 'shadow-overlay')` vaut `'shadow-overlay'`, `cn('shadow-float', 'shadow-card')` vaut `'shadow-card'` ; le voir rouge ; mutation nommée : `shadow: ['float']` gardé ; déclarer `card` et `overlay` dans `extendTailwindMerge` ; vérifier vert

## 4. Primitives

- [ ] 4.1 Écrire `resources/js/components/ui/card.test.tsx` : `<Card>` rend un `div` `data-slot="card"` aux classes `rounded-12 border-rule bg-surface-1 shadow-card overflow-hidden` ; `variant="featured"` aux classes `border-rule-strong bg-surface-2 shadow-card` sans `bg-surface-1` ; `className` fusionné par `cn` ; le voir rouge ; mutations nommées : `featured` qui garde `bg-surface-1`, `shadow-float` au lieu de `shadow-card` ; écrire `Card` (D3) ; vérifier vert
- [ ] 4.2 Mettre à jour `resources/js/components/section-label.test.tsx` (le créer s'il manque) : plus de `border-b` ni `pb-2.5`, classe `mb-2`, toujours un `h2` et la valeur à droite ; le voir rouge ; mutation nommée : filet gardé ; restyler `SectionLabel` ; vérifier vert
- [ ] 4.3 Mettre à jour `resources/js/components/ui/controls.test.tsx` (D4) : `input` et `native-select` en `bg-surface-2` à contour `border-input` (qui pointe sur `rule-strong`) ; case à cocher décochée à bordure `ink-4` ; bouton `outline` à contour `rule` ; aucun bouton ni champ ne porte `shadow-*` ; le voir rouge ; mutations nommées : champ resté en `bg-surface-1`, `shadow-card` posé sur un bouton ; restyler `input`, `native-select`, `checkbox`, `button`, `field` ; vérifier vert
- [ ] 4.4 Mettre à jour `badge` : pastille neutre `bg-surface-3` (valeur de la spec `0.245 0.008 260` portée par le token) ; vérifier par le test de page existant de `/courses` (« SANS RATING ») vert

## 5. Cadre et éléments superposés

- [ ] 5.1 Mettre à jour `resources/js/components/ui/alert-dialog.test.tsx` : la feuille porte `bg-surface-1`, `border-t border-rule` et `shadow-overlay` ; le reste du test inchangé (focus sur « Annuler », voile, Échap) ; le voir rouge ; mutation nommée : `shadow-float` sur la feuille ; restyler `alert-dialog` ; vérifier vert
- [ ] 5.2 Restyler `popover` et `calendar` en `shadow-overlay` ; étendre le test du champ date de l'éditeur (`date-field`) : le popover ouvert porte `shadow-overlay` ; mutation nommée : `shadow-float` gardé ; vérifier vert
- [ ] 5.3 Mettre à jour `app-nav.test.tsx` et `toaster.test.tsx` : barre d'onglets et bouton Importer en `shadow-float`, fond de la barre `bg-surface-2` ; toast en `shadow-float` ; le voir rouge sur le test qui n'attendait pas la classe ; mutation nommée : `shadow-card` sur la barre ; vérifier vert, puis `make test-frontend FILES=resources/js/layouts` vert

## 6. Écrans I : accueil, Rounds, round, éditeur

Pour chaque écran : test Vitest rouge sur la carte (`data-slot="card"`, variante, filets `divide-rule-soft`), recomposition avec `Card`, vert, puis capture « après » à 390 px et 320 px et montage côte à côte (D9). Aucun texte, ordre ni comportement ne change : les tests de contenu existants restent verts sans modification.

- [ ] 6.1 Accueil (`pages/home.tsx`) : classement « INDEX » dans une carte, rangée des imports à vérifier dans une carte, « DERNIER ROUND » en carte `featured` ; test : trois lignes de classement dans un seul `data-slot="card"`, « DERNIER ROUND » dans la seule carte `featured` de la page ; mutations nommées : une carte par ligne, « DERNIER ROUND » en `default` ; vérifier vert et capture
- [ ] 6.2 Rounds (`pages/rounds/index.tsx`) : liste des rounds dans une carte ; test : chaque round est une ligne de la même carte, aucune carte `featured` (scénario « Aucune autre carte en avant ») ; mutation nommée : carte `featured` ; vérifier vert et capture
- [ ] 6.3 Page d'un round (`pages/rounds/show.tsx`, `net-leaderboard`, `round-scorecard`) : classement net et carte de score chacun dans une carte, sous-totaux en `bg-surface-2`, grille en `px-3` ; test : deux cartes `default`, rangée « TOTAL · PAR 71 » en `bg-surface-2` ; mutation nommée : sous-total resté en `bg-surface-1` ; vérifier vert, capture, et à 320 px avec quatre joueurs aucune barre de défilement horizontal (`document.documentElement.scrollWidth === 320` dans la passe navigateur, R1)
- [ ] 6.4 Éditeur (`round-editor`, `score-grid`, `line-players`, `date-field`, `editor-save-bar`) : champs du haut dans une carte, lignes de joueurs dans une carte, grille dans une carte en `px-3` ; cases en `bg-surface-2` à contour `rule-strong` ; bouton bloqué toujours `bg-surface-3` ; test : chaque champ a un ancêtre `data-slot="card"`, case « Score trou 1 » en `bg-surface-2` ; mutations nommées : champ hors carte, case en `bg-surface-1` ; vérifier vert, capture, 320 px sans défilement de côté
- [ ] 6.5 Vérification d'un import (`pages/imports/show.tsx`) : même composition que 6.4 sous la photo ; vérifier ses tests existants verts et capture

## 7. Écrans II : Importer, Handicaps, Calcul, Coups, Joueurs, Parcours, connexion

- [ ] 7.1 Importer (`import-upload`, `import-tile`, `import-list`, `pending-photos`) : groupe de tuiles en `shadow-card`, liste « IMPORTS » et « EN ATTENTE D'ENVOI » chacune dans une carte ; test : le libellé « IMPORTS » est suivi d'une carte qui porte la ligne de l'import, sans `border-b` sur le libellé (scénario « Imports » de `app-shell`) ; mutation nommée : liste hors carte ; vérifier vert et capture
- [ ] 7.2 Handicaps (`pages/handicaps/index.tsx`, `differential-bars`, `scoring-stats`, `round-history`) : index en carte `featured` (« — » compris), graphique, STATS et historique chacun dans une carte ; cases par par en `bg-surface-2` ; test : l'index « 10,0 » et le « — » de Sean sont dans la carte `featured` ; cases « PAR 3 » en `bg-surface-2` ; barre qui ne compte pas en `bg-bar` ; mutations nommées : index hors carte, case par par en `bg-surface-1` ; vérifier vert et capture
- [ ] 7.3 Calcul de l'index (`handicaps/computation/*`) : chaque étape dans une carte, `step-heading` sans filet 8 px au-dessus, étape finale (`index-step`) en `featured` ; test : « 02 DIFFÉRENTIEL » sans `border-b`, une seule carte `featured`, celle de l'index ; mutation nommée : filet gardé sous le libellé d'étape ; vérifier vert et capture
- [ ] 7.4 Partie virtuelle, seulement si `virtual-match` est fusionné (note de 1.1) : encadré « Aurait gagné », classement net et carte combinée en cartes `default` ; test sur la page `/rounds/compare` ; mutation nommée : carte `featured` ; vérifier vert et capture. Sinon cocher avec la mention « sans objet : virtual-match non fusionné » et noter dans la proposition de `virtual-match` qu'il reprend `Card`
- [ ] 7.5 Coups (`strokes-planner`, `stroke-hole-grid`, `segmented-control`) : liste des joueurs dans une carte (cases à cocher dedans, exception `ink-4` sur `surface-1`), un bloc de résultat par joueur dans une carte ; sélecteur posé sur le fond en `bg-surface-1` ; test : « reçoit 16 coups » dans une carte, case d'un trou à coup en `bg-surface-3` ; mutation nommée : bloc hors carte ; vérifier vert, capture, 320 px sans défilement de côté
- [ ] 7.6 Joueurs (`pages/players/index.tsx`, `inline-form`) : champ « Nouveau joueur » et « Ajouter » dans une carte, liste des joueurs dans une carte 24 px dessous ; pastille d'alias en `bg-surface-2` ; test : la ligne de Manu est dans une carte, le champ a un ancêtre carte ; mutation nommée : filet gardé entre le formulaire et la liste ; vérifier vert et capture
- [ ] 7.7 Parcours (`pages/courses/index.tsx`, `lookup-status`, `sgt-outcome`, `manual-rating-form`) : un bloc de parcours par carte, lignes de tee ou de candidat séparées par `rule-soft`, champs « RATING » et « SLOPE » en `bg-surface-2` ; test : « BETHPAGE BLACK » dans une carte, « SANS RATING » en `bg-surface-3` ; mutation nommée : champ en `bg-surface-1` ; vérifier vert (tests de poll existants compris) et capture
- [ ] 7.8 Connexion (`pages/login.tsx`) : champ et bouton dans une carte ; test : le champ du code a un ancêtre carte ; mutation nommée : champ hors carte ; vérifier vert, capture, puis `make test-backend FILES=tests/Feature/LoginTest.php` vert

## 8. Documentation

- [ ] 8.1 Écrire `docs/adr/0017-refonte-en-profondeur.md` (D8) : statut, contexte (getdesign.md, fiche `linear.app`), alternatives de D1, D2, D3, décision, conséquences (exceptions reconduites avec leurs nouveaux ratios, case décochée à 2,02) ; passer l'ADR 0013 à « Remplacée en partie par 0017 » et mettre à jour la table de `docs/adr/README.md` ; vérifier les liens par `make lint`
- [ ] 8.2 Réécrire dans `DESIGN.md` la direction, le tableau des tokens (valeurs et hex de D1), les rayons et ombres (D2), la règle d'empilement (D4), les cartes en avant (D5), le contraste (D6) et `Card` dans les composants ; vérifier qu'aucune valeur de l'ancien tableau (`#0E0F12`, `#141619`, `#191B1D`, `#24272A`, `#17181B`, `#2B2E32`) ne reste (`grep`)
- [ ] 8.3 Ajouter les lignes de `CHANGELOG.md` sous `[Unreleased]` selon `AGENTS.md` (« Changed » : surfaces, cartes, ombres ; « Added » : primitive `Card`) ; vérifier `make lint`

## 9. Vérification

- [ ] 9.1 `make test-frontend` et `make test-backend` verts ; `AppIconsTest`, `WebManifestTest`, `DocumentHeadTest` et `OfflinePageTest` verts sans modification (le fond n'a pas changé)
- [ ] 9.2 `make check` vert ; aucune règle affaiblie, aucun test retiré
- [ ] 9.3 Passe navigateur avec browser-use (`make up`, `make demo`, `make dev`, `make browser`, puis `make dev-stop`) : chaque écran à 390 px et 320 px, feuille de suppression, popover du calendrier et toast ouverts ; aucun défilement horizontal ; contour de focus visible au clavier dans une carte ; montages côte à côte complets dans `reports/captures/depth-redesign/` (un par écran et par largeur, AVANT à gauche, APRÈS à droite) ; rapporter ce qui a été vu
- [ ] 9.4 Relire les critères d'acceptation des huit deltas un à un et cocher chacun ; lister pour le mainteneur ce qui reste à voir sur un vrai iPhone (lisibilité des niveaux en plein jour, R2 ; case décochée, R3), à ajouter sous « Reste du port » de `ROADMAP.md`

## Workflow follow-up

- Pull request du code, puis archivage du changement dans une seconde pull request (`/opsx:archive depth-redesign`), avec mise à jour de l'entrée 26 de `ROADMAP.md`.

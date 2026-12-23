# Tasks

Condition de départ : `polish-mobile-feel` (29) fusionnée et archivée, branche `feat/redesign-courses-page` partie de `main`. Chaque section finit par `make format`, `make check` au vert et un commit. Après un échec, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Date du dernier round (design D3)

- [ ] 1.1 Relire `manual-rating-form.tsx`, `course-action.tsx`, `FormStatus`, `press-dim`, `touch-target` et `NAME_FIELD` après 29, et corriger `design.md` si un nom a changé. `ROADMAP.md`, « Usage quotidien » : entrée 30 `redesign-courses-page`, dépend de 29, en cours, une phrase de résumé. Preuve : `make openspec ARGS="validate redesign-courses-page --strict"` passe.
- [ ] 1.2 RED : dans `tests/Feature/Courses/CoursesPageTest.php`, un parcours joué le 2026-03-02 et le 2026-10-17 donne `lastPlayedOn` à `2026-10-17`, et le test du nombre de requêtes garde ses valeurs. Mutation nommée : la date du round le plus ancien. `make test-backend FILES=tests/Feature/Courses/CoursesPageTest.php` échoue.
- [ ] 1.3 GREEN : ajouter `lastPlayedOn` à `CourseOverview` et à son type PHPStan. `ARCHITECTURE.md` : la phrase sur `CourseOverview`. Les tests de 1.2 et ceux de la page Coups passent, celle-ci sans la clé nouvelle.

## 2. Fonctions pures (design D1, D2)

- [ ] 2.1 RED : `resources/js/lib/courses.test.ts`, valeurs littérales de la spec. Recherche : « québec » trouve « Magog, Quebec, Canada », « blue pay » trouve « PAYNES VALLEY / Blue » et lui seul, « l’oise » trouve « L'OISE », un champ vide ou d'espaces garde tout. Tri : 144, puis 70,8 / 134 avant 67,8 / 134 ; « Récents » ; égalité dans l'ordre reçu ; la liste reçue n'est pas modifiée. Moyenne : 144, 131, 120 et un parcours sans rating donnent 132 ; aucune rating donne `null`. Groupe : un parcours relancé qui garde sa rating et un parcours sans ligne sont « à régler ». Mutations nommées : `some` au lieu d'`every` ; rating ignorée à égalité de slope ; parcours sans rating compté à 0. Les tests échouent.
- [ ] 2.2 GREEN : écrire `resources/js/lib/courses.ts`. Les tests de 2.1 passent (`make test-frontend`).

## 3. Lignes repliables et groupes (design D4 à D6)

- [ ] 3.1 RED : dans `resources/js/tests/pages/courses.test.tsx`, les deux groupes, leur ordre, leur nombre et le rappel ; « Confirmés » seul quand tout l'est ; la ligne fermée de chaque statut (« Sans rating », pastille, note) ; le slope moyen et son absence ; « 25 PARCOURS ». Reprendre les tests de contenu existants en ouvrant d'abord la ligne, sans affaiblir leurs attentes. Mutations nommées : un parcours relancé laissé dans « Confirmés » ; la moyenne calculée sur les résultats de la recherche. Les tests échouent.
- [ ] 3.2 RED : ouverture. Une ligne à la fois, `aria-expanded`, bouton nommé « BETHPAGE BLACK · Red », champs pré-remplis ; confirmation reçue : la ligne est dans « Confirmés », refermée, focus sur « Parcours » ; correction reçue : elle reste ouverte ; relecture toutes les 2 s : ligne ouverte et saisie gardées ; refus reçu après l'ouverture d'une autre ligne : les deux ouvertes, message visible. Mutations nommées : clé d'ouverture sans le groupe ; détail démonté pendant l'écriture. Les tests échouent.
- [ ] 3.3 GREEN : écrire `course-row.tsx` et `slope-bar.tsx`, la variante `tone` de `SectionLabel`, l'état de la page, et la proposition en « 71,4 / 144 » puis « Tee Red, lu sur la carte SGT » dans `sgt-outcome.tsx`, avec « Confirmer » plein. Retirer `RatingPill`. Les tests de 3.1 et 3.2 passent.
- [ ] 3.4 RED puis GREEN : barre. `slope-bar.test.tsx` attend 89 % à 144, 53 % à 108, la marque à 58 %, `aria-hidden`, l'état entier sous mouvement réduit, et une ligne montée après l'entrée sans état initial. Mutation nommée : `useEntered` appelé dans chaque ligne. `theme-contrast.test.ts` et `reduced-motion.test.ts` passent sans exception nouvelle.
- [ ] 3.5 `DESIGN.md` : « Composants » (Parcours, `SectionLabel`), « Mouvement » (barre, détail d'une ligne), usages de `text-display-xl` et `text-num-20`. `CHANGELOG.md`, `### Changed`. Preuve : `make check` vert, commit.

## 4. Recherche, tri et pagination (design D7, D8)

- [ ] 4.1 RED puis GREEN : déplacer `segmented-control.tsx` sous `components/`, l'ouvrir à N positions et à `disabled`. Test : trois radios de même largeur, curseur sur la troisième, clavier, désactivation. Les tests de la page Coups passent sans modification hors du chemin d'import.
- [ ] 4.2 RED : tests de page avec 25 parcours fabriqués. Tri par défaut « Difficulté » ; « Récents » montre « 17.10.2026 » ; « 1–10 sur 25 », puis « 21–25 sur 25 » avec « Page suivante » désactivé ; aucune pagination à 10 ; retour à la première page après une frappe ou un tri ; « Aucun parcours pour « zzz ». » sans tri ni groupe ; « Effacer la recherche » vide le champ et lui laisse le focus ; nombre annoncé ; aucune requête pendant la frappe ; contrôles désactivés pendant une écriture. Mutations nommées : page non remise à 1 ; « À régler » paginé. Les tests échouent.
- [ ] 4.3 RED : la page suit le parcours ouvert corrigé de 144 à 100 (« 21–25 sur 25 »), et la deuxième page vidée d'un groupe de 11 rend les 10 premiers. Mutation nommée : page bornée sans suivre la ligne ouverte. Les tests échouent.
- [ ] 4.4 GREEN : écrire `course-search.tsx` et `list-pager.tsx`, et les brancher. Les tests de 4.2 et 4.3 passent.
- [ ] 4.5 `DESIGN.md` : `course-search`, `list-pager`, `segmented-control` partagé. `CHANGELOG.md`, `### Added` : recherche, tri, pagination. Preuve : `make check` vert, commit.

## 5. Vérification d'ensemble

- [ ] 5.1 Mettre à jour `.ai/skills/verify-golf-handicaps/features/courses-and-players.md` : ouvrir la ligne avant d'agir, états attendus (« Confirmés », « À régler »), recherche, tri, pagination absente de `make demo`. Preuve : le test qui compare la carte aux pages passe.
- [ ] 5.2 Après `make build`, avant `make demo`, en lecture seule sur la base locale : les trois pages, les trois tris, « québec », « zzz », à 390 et 320 px. Relever la hauteur de la première page et `scrollWidth`. Preuve : captures sous `reports/captures/redesign-courses-page/`, jamais versionnées, sans défilement horizontal.
- [ ] 5.3 Passe avec le skill `verify-golf-handicaps`, du lancement au nettoyage, `make data-save` avant `make demo` : confirmer « PAYNES VALLEY / Blue », corriger puis retirer « BETHPAGE BLACK / Red », saisir 160 en slope puis ouvrir une autre ligne avant la réponse, le tri et la recherche gardés après « Enregistrer », le clavier seul de la recherche à « Confirmer », le mouvement réduit. Console lue. Sur un vrai iPhone, à la charge du mainteneur et noté dans `ROADMAP.md` : le clavier sur les champs d'une ligne ouverte en bas d'écran.
- [ ] 5.4 Relire chaque scénario des cinq deltas et noter dans le compte rendu le test ou la capture qui le prouve. Mettre à jour le statut de l'entrée 30. Preuve : aucun scénario sans preuve, `make check` vert, commit.

## Workflow follow-up

- Archiver le changement dans une pull request séparée, une fois les critères d'acceptation vérifiés et `make check` vert.

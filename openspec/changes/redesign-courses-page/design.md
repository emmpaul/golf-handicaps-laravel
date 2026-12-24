# Design : page Parcours, l'échelle de difficulté

## Context

Voir `proposal.md` pour le besoin. Le prototype retenu est « B. L'échelle », essayé avec les 25 parcours de la base locale à 390 et 320 px : sa première page fait environ 1 600 px au lieu de 7 494.

- `CourseController::index` envoie déjà tous les parcours, avec l'état de leur recherche. La page les relit toutes les 2 s tant qu'une recherche court.
- `CourseRow` porte son attente (`CourseActionScope`), `ManualRatingForm` son `useForm`. Démonter la ligne perd la saisie et le refus affiché.
- `SegmentedControl` ne connaît que deux positions, et sert à la page Coups.
- `polish-mobile-feel` (29) change `manual-rating-form.tsx`, `course-action.tsx` et leurs tests, et apporte `FormStatus`, `touch-target`, `press-dim` et `NAME_FIELD`. **L'apply commence une fois 29 fusionnée et archivée.** Aucune exigence n'est modifiée par les deux changements.

## Goals / Non-Goals

**Goals :**

- Garder tels quels les formulaires, les actions, les routes et les messages : seuls changent leur place et, pendant une écriture, les boutons désactivés (D4).
- Mettre recherche, tri, moyenne et découpage en pages dans des fonctions pures, testées sans rendu.

**Non-Goals :**

- Une primitive d'accordéon ou de pagination générique : un seul usage.
- Garder l'état de la page d'une visite à l'autre.

## Decisions

### D1. Tout dans le navigateur

Recherche, tri et pages se calculent sur la liste déjà reçue. La réponse est immédiate, la moyenne et le nombre de parcours portent sur tout, et la relecture toutes les 2 s ne change pas. Un parcours pèse quelques centaines d'octets ; le groupe en ajoute environ deux par semaine.

Écarté : `paginate()` côté serveur, une requête par frappe, un état dans l'adresse à concilier avec la relecture, et une seconde requête pour la moyenne. À revoir au-delà de quelques centaines de parcours.

### D2. `lib/courses.ts`

Fonctions pures, sans React :

- `isConfirmed(course)` : statut `confirmed` et rating présente. Tout le reste est « À régler », paire sans ligne comprise ;
- `matchesSearch(course, query)` : `query` découpée aux espaces, chaque mot cherché dans nom, tees, `sgtCourseName` et `sgtCourseLocation`. Des deux côtés : `normalize('NFD')`, diacritiques retirés, minuscules, `’` ramenée à `'` ;
- `sortCourses(courses, sort)` : copie triée. Le tri de JavaScript est stable, donc l'égalité garde l'ordre du serveur (nom puis tees) et « Nom » rend la liste telle quelle ;
- `averageSlope(courses)` : `Math.round` de la moyenne des slopes non nuls, `null` sans rating ;
- `PER_PAGE = 10` et `pageOf(index)`.

### D3. `lastPlayedOn`

`CourseOverview` ajoute `lastPlayedOn` (`yyyy-mm-dd`), le `played_on` du round que `distinct on` retient déjà : le plus récent de la paire. Aucune requête de plus. C'est un jour civil, donc ni instant ni fuseau. `StrokesController` choisit ses clés et ne l'envoie pas. La méta l'écrit par `formatDottedPlayedOn` (« 17.10.2026 ») : sans année, un tri sur deux saisons serait illisible.

### D4. L'état de la page

Tenu par `CoursesIndex` :

| État | Valeur |
| --- | --- |
| `query`, `sort` | texte tapé, tri |
| `page` | page affichée |
| `open` | `{ key, group }` de la dernière ligne ouverte, ou `null` |
| `held` | liste de `{ key, group }`, un élément au plus par parcours : les lignes dont une écriture attend ou n'a pas réussi |
| `writing` | `{ key, group }` de la ligne dont l'écriture attend sa réponse, ou `null` |

**Lignes ouvertes.** Une ligne est ouverte si `open` ou un élément de `held` donne sa clé **et** son groupe. Un parcours qui change de groupe se referme donc sans code dédié.

- Une ligne entre dans `held` au départ de son écriture. Elle en sort à sa propre réussite, quand on la referme, ou par une recherche, un tri ou un changement de page. L'écriture d'une autre ligne n'y touche pas : la saisie et les erreurs vivent dans le `useForm` de chaque `ManualRatingForm`, et `held` les garde montées.
- **Une réussite est un `onSuccess` sans toast d'erreur.** Un refus arrive de deux façons : une erreur de validation par `onError`, ou un refus métier (`DomainException` : « Aucune proposition à confirmer », « Tee absent de la carte SGT », « Parcours SGT absent des candidats », « Parcours déjà sans rating », « Parcours introuvable »). `bootstrap/app.php` rend ce dernier par un flash `toast` de type `error`, sans `errors` : Inertia appelle alors `onFlash`, puis `onSuccess`. Un `onFlash` dont `flash.toast?.type` vaut `error` marque donc l'écriture comme refusée, et l'`onSuccess` qui suit laisse la ligne dans `held`. La marque ne vaut que pour cette visite. `writing` repasse à `null` par `onFinish`, appelé dans tous les cas.
- La réponse d'un refus relit aussi les parcours. Si le parcours a changé de groupe ailleurs, sa ligne se referme par la règle du groupe : « Parcours déjà sans rating » sur une ligne de « Confirmés » la fait passer dans « À régler », refermée. Après « Parcours introuvable », le parcours n'a plus de round : sa ligne quitte la liste. Si sa rating a changé sans changer de groupe, les champs repartent des valeurs du serveur : c'est la clé actuelle de `ManualRatingForm`, gardée. Le message sous le champ part alors avec la saisie qu'il visait.
- Toucher une ligne ouverte la retire de `open` et de `held`, sauf si `writing` la désigne : le toucher est alors sans effet, sinon le formulaire se démonterait et le refus se perdrait.
- Un `onFinish` sans `onSuccess` ni `onError` (réseau coupé, erreur 500) remet `writing` à `null` et laisse la ligne dans `held` : rien n'est enregistré, la saisie reste.
- Recherche, tri et changement de page remettent `open` à `null` et vident `held`. Ils sont désactivés pendant `writing`.

**Une écriture à la fois.** Les écritures sont des visites Inertia synchrones, et @inertiajs/core 3.9.1 n'en garde qu'une (`maxConcurrent: 1`, `interruptInFlight`) : une seconde interrompt la première, qui ne reçoit que `onFinish`. Tant que `writing` n'est pas `null`, « Enregistrer », « Retirer la rating », « Confirmer », « Retenir », « Choisir » et « Relancer la recherche » sont donc désactivés sur toutes les lignes. Entrée n'envoie rien non plus : un formulaire dont le bouton d'envoi est désactivé ne se soumet pas. Seule la ligne de `writing` montre l'indicateur. La relecture toutes les 2 s est une visite `async` : elle n'interrompt aucune écriture.

Chaque `onStart`, `onFlash`, `onSuccess` et `onFinish` de `CourseAction` et de `ManualRatingForm` passe par le contexte de la ligne, qui prévient la page. `useForm` les appelle même si la réponse a démonté la ligne.

**Focus.** Après le rendu où une réponse referme sa ligne, ou où une ligne refermée quitte la page affichée, le titre « Parcours » (`tabIndex={-1}`) prend le focus avec `preventScroll` si `document.activeElement` est `body`. Ce seul test couvre l'élément démonté avec la ligne et le bouton touché, que sa désactivation prive du focus. Un champ d'une autre ligne garde le sien, donc le clavier du téléphone.

**Page affichée.** Elle se calcule au rendu : celle du parcours confirmé que désigne `open` s'il y en a un, sinon `page`, ramenée à la dernière page existante. Si le résultat diffère de `page`, `page` le prend pendant le rendu, comme `useChangedSinceMount` ajuste son état, sans `useEffect`. Refermer la ligne, en ouvrir une autre ou retirer la rating part donc de la page à l'écran, et les flèches aussi.

Une ligne confirmée de `held` ne fait pas changer de page, mais s'affiche toujours, à son rang, en plus des dix de la page : sinon la correction d'une autre ligne, qui emmène la page, démonterait un refus. « 21–25 sur 25 » ne la compte pas. Refermée, elle rejoint sa page.

Une écriture Inertia garde l'état local (`preserveState` vaut `true` hors `GET`), et `preserveScroll` est déjà posé. À confirmer à l'écran : la recherche, le tri et la page survivent à « Enregistrer ».

Écarté :

- rendre les refus métier en erreurs de validation : ils changeraient de place à l'écran, et le toast sert à toute l'application ;
- laisser ouvertes toutes les lignes touchées, ce qui recrée la page longue ;
- empêcher d'ouvrir ou de remplir les autres lignes pendant une écriture : seul l'envoi gêne ;
- des écritures `async`, qui ne s'interrompent pas : deux réponses arrivées dans le désordre remettraient à l'écran une liste périmée ;
- une file d'écritures : un envoi différé, donc un refus loin du geste.

### D5. La ligne

`components/courses/course-row.tsx`. Le bouton est dans le titre de niveau 3 et ne contient que le nom et les tees ; son `::after` couvre l'en-tête de la ligne. Tout l'en-tête se touche, et le lecteur d'écran lit « BETHPAGE BLACK · Red, réduit » au lieu de la ligne entière. `aria-expanded` et `aria-controls` ; le slope est précédé de « Slope » en texte masqué. L'en-tête prend `press-dim`, parce que `:active` remonte aux parents.

Le `<li>` garde son `aria-label` « BETHPAGE BLACK / Red ». Les deux listes se nomment par leur `SectionLabel` (`aria-labelledby`), qui gagne une variante `tone="accent"`.

Le détail n'est monté qu'ouvert, et entre par l'utilitaire `reveal`. La hauteur ne s'anime pas (règle de `DESIGN.md`). `useChangedSinceMount` y suit toujours l'arrivée d'une proposition : monté à l'ouverture, le détail n'a qu'une entrée. Le chevron tourne en `--dur-fade`.

### D6. La barre

`components/courses/slope-bar.tsx`, `aria-hidden` : rail `surface-3` de 6 px, remplissage `ink`, marque de 2 px à 58 % en `ink-3`, du décor doublé par le slope et le repère 113 écrits. L'échelle va de 55 à 155, les bornes de la saisie : `slope − 55` donne le pourcentage. Une échelle resserrée sur 108 à 144 grossirait des écarts faibles, et bougerait à chaque nouveau parcours.

Le remplissage a pour largeur ce pourcentage. L'entrée le mène de `scaleX(0)` à `scaleX(1)`, origine à gauche, en `--dur-bar`. Un seul `useEntered()` dans la page, transmis par les lignes à la barre dans sa prop `entered` : une ligne montée plus tard par un tri, une recherche, une page ou un changement de groupe est entière d'emblée, et tout l'est dès la première image sous mouvement réduit. `SlopeBar` n'appelle pas le hook : son test couvre le dessin des deux états, ceux de la page couvrent le moment de l'entrée.

### D7. `SegmentedControl` à N positions

Le composant passe de `components/strokes/` à `components/`. Le type devient un tableau d'au moins deux options, les colonnes `grid-auto-flow: column` à largeur égale, le curseur `width: calc((100% − 8px) / n)` et `translateX(index × 100 %)`. À deux positions, le rendu de la page Coups ne change pas. Il gagne `disabled`.

### D8. Recherche et pagination

- `components/courses/course-search.tsx` : `Input` de 48 px (16 px de texte, donc sans zoom iOS), `type="text"`, `inputMode="search"`, `enterKeyHint="search"`, attributs `NAME_FIELD`, nom accessible « Chercher un parcours », icône à gauche, « Effacer la recherche » de 44 px à droite quand le champ est rempli. `type="search"` est écarté : sa croix native ferait double emploi. Une région `role="status"` toujours montée annonce « 2 parcours trouvés », « 1 parcours trouvé » ou « Aucun parcours pour « zzz ». ».
- `components/courses/list-pager.tsx` : `nav` nommée « Pages des parcours confirmés », deux `Button` à icône, et « 1–10 sur 25 » avec un tiret demi-cadratin. Quand une flèche change la page, le titre « Confirmés » (`tabIndex={-1}`) prend le focus avec `preventScroll`, puis la page saute à lui sans défilement doux : une action répétée ne s'anime pas.

Écarté : « Afficher plus », qui refait la page longue ; le défilement infini, qui rend le lien du bas inatteignable.

### D9. Le slope moyen

`text-display-xl` (88 px), comme l'index de la page Handicaps, avec le texte en `text-body-13` à droite, sur quatre lignes à 320 px. Il ne suit pas la recherche : un chiffre de 88 px qui saute à chaque frappe attirerait l'œil loin des résultats.

## Risks / Trade-offs

- [Depuis la page d'un round, le parcours peut être sur la page 2 ou 3] → accepté : la recherche le trouve en quelques lettres. Un lien direct relève de `course-page` (22).
- [Une recherche par lieu garde un parcours dont le lieu n'est visible qu'ouvert] → accepté : le lieu s'affiche en ouvrant la ligne.
- [Relancer la recherche SGT oublie le lieu : le parcours peut sortir d'un filtre « québec »] → accepté : « Recherche relancée. » s'affiche, et effacer le filtre le montre en tête, dans « À régler ».
- [Confirmer une proposition demande un toucher de plus] → accepté avec le prototype B : la pastille ambre dit quoi ouvrir.
- [Une réponse lente retient l'envoi des autres lignes] → accepté : elles se remplissent en attendant, et aucun refus ne se perd.
- [29 n'est pas encore fusionnée] → relire `manual-rating-form.tsx` et `course-action.tsx` après sa fusion ; si `FormStatus` ou `press-dim` a changé de nom, corriger ce design avant l'apply.
- [Le jeu de démonstration n'a que trois parcours, donc aucune pagination] → tests avec 25 parcours fabriqués, et passe navigateur en lecture seule sur la base locale avant `make demo`.
- [Ni la démonstration ni la base locale n'ont de candidats, de tees lus ou de noms longs à régler, et jsdom ne mesure rien] → une passe à 390 et 320 px avec ces cas ajoutés aux props de la réponse, sans écriture en base. `base.css` pose `overflow-x: clip` : une page cassée ne défile pas de côté, donc la passe mesure les bords des éléments.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.

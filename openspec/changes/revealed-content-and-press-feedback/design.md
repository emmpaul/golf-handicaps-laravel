# Design : contenu révélé et appui des boutons

## Context

Voir `proposal.md` pour le besoin. L'état du code qui compte ici :

- `components/ui/button.tsx` déclare déjà `scale` dans sa transition de 150 ms (`ease-out`), mais aucune classe `active:` ne s'en sert. Seul `editor-save-bar.tsx` ajoute `active:not-disabled:scale-[0.98]`.
- `buttonVariants` habille aussi des liens (`ActionLink` d'`import-list.tsx`), désactivés par `aria-disabled`, et le calendrier : ses jours et ses flèches de mois, sans taille (`size: null`).
- Les contenus visés sont des rendus conditionnels, sauf « Distances », un `<details>` natif dont les cases restent montées.
- `lib/motion.ts` porte les entrées pilotées par React (`useEntered`, `useSwap`). `base.css` ramène à 0,01 ms les animations de `*`, `::before` et `::after` sous mouvement réduit.
- Les imports et les recherches se relisent toutes les 2 s : une entrée ne doit pas rejouer à chaque relecture.
- `ImportList` donne la corbeille à un import en attente, et aucune action à un import en lecture. Quand la lecture est désactivée ou le budget atteint, `ReadScorecardImport` passe l'import de `queued` à `reading` puis `failed` sans appeler l'IA : la liste ne voit presque jamais `reading`, et le bloc des actions reste monté.

## Goals / Non-Goals

**Goals :**

- Une seule définition du contenu révélé, donc une seule durée et une seule distance à changer.
- Aucune minuterie ni image d'attente en JavaScript.

**Non-Goals :**

- Une primitive de repli à hauteur animée, ou le remplacement du `<details>`.
- Une animation de sortie, qui obligerait à garder monté un contenu retiré.

## Decisions

### D1. Un utilitaire CSS `reveal`

`app.css` gagne des images clés `reveal` (départ : opacité 0, `translate: 0 -6px`) et un utilitaire Tailwind `@utility reveal`, qui les joue en `var(--dur-fade)` et `var(--ease-design)`. Une animation CSS part quand l'élément reçoit la classe, à son montage ou plus tard, et ne rejoue pas quand React met à jour le même nœud sans toucher à la classe : c'est le comportement voulu sous relecture. L'élément est interactif dès sa première image.

L'animation est déclarée dans `@media (prefers-reduced-motion: no-preference)`. La règle globale de `base.css` ne suffit pas : ses sélecteurs n'atteignent pas `::details-content` (D3).

Écarté :

- `useEntered`, qui demande un état et deux `requestAnimationFrame` par élément ;
- les classes `animate-in` de `tw-animate-css`, comme le calendrier : il faudrait répéter quatre classes à chaque endroit, ou les réunir dans une constante de plus ;
- `@starting-style`, équivalent ici, mais sans effet sur le `<details>`, dont le contenu ne se remonte pas.

### D2. `useChangedSinceMount` écarte l'ouverture de la page

`lib/motion.ts` gagne `useChangedSinceMount(value)` : `false` tant que `value` garde sa valeur du premier rendu, puis `true` pour de bon dès qu'elle a changé. L'état s'ajuste pendant le rendu, comme dans `distances-block.tsx`, pour que la classe soit là au montage du contenu.

| Endroit | Valeur suivie | Porteur de `reveal` |
| --- | --- | --- |
| `import-list.tsx`, `ImportLine` | l'import attend sa lecture (`isWaiting(item)`) | le bloc des actions, hors attente seulement |
| `courses/index.tsx`, `CourseRow` | un parcours SGT est retenu | la racine de `SgtCourse` |
| `courses/index.tsx`, `CourseRow` | la sorte de choix (`proposed`, `choose_tee`, `choose_course` ou rien) | la racine d'`Outcome` |
| `distances-block.tsx` | le bloc est ouvert | `::details-content` (D3) |
| `strokes-planner.tsx` | aucune : rien n'est coché à l'ouverture | chaque `li` |
| `players/index.tsx` | aucune : aucun joueur n'est ouvert à l'ouverture | le panneau |

Sur Importer, le bloc porte `reveal` quand la valeur a changé et que l'import n'attend plus. De `reading` à `ready`, il se monte avec la classe. De `queued` à `failed` ou `ready` entre deux relectures, le bloc déjà monté reçoit la classe, et toutes ses actions entrent, corbeille comprise. Une relance retire la classe pendant l'attente, et la fin de la lecture la remet : l'entrée rejoue. Essai fait dans Chromium 159 : la classe ajoutée à un nœud déjà affiché le ramène à l'opacité 0 et 6 px plus haut, puis il est en place 300 ms après ; retirée puis remise, elle rejoue.

Écarté pour ce bloc :

- suivre « l'import a des actions » : vrai dès l'attente à cause de la corbeille, donc aucun changement de `queued` à `failed` ;
- une `key` tirée de l'attente, qui remonte le bloc : l'entrée jouerait aussi, mais la feuille « Supprimer cet import ? », dont l'état vit dans le bloc, se fermerait sous le doigt, et le focus serait perdu.

La raison d'un échec (`item.failure`) et la note d'une recherche (`course.note`) restent hors des porteurs : elles s'affichent d'un coup, avec la pastille ou le statut dont elles donnent la raison.

Sur Parcours, le hook vit dans `CourseRow` et non dans `SgtOutcome`, qui n'est monté qu'à l'arrivée du résultat et ne verrait donc jamais de changement. Deux porteurs frères plutôt qu'un bloc commun : après « Confirmer », la proposition est démontée et `SgtCourse` reste le même nœud, donc il ne rejoue rien.

### D3. « Distances » anime `::details-content`

Classe `open:details-content:reveal` sur le `<details>`, posée quand `useChangedSinceMount(open)` est vrai ou que le bloc était replié à l'ouverture.

Essai fait pendant la proposition, page statique ouverte trois fois de suite dans un Chromium sans interface :

| Animation posée sur | 1re ouverture | 2e | 3e |
| --- | --- | --- | --- |
| le `div` du contenu | joue | ne joue pas | ne joue pas |
| `::details-content` | joue | joue | joue |

Chromium ne recalcule pas le style d'un contenu replié : l'animation du `div` n'est jamais retirée, donc jamais relancée. Firefox 162 rejoue celle du `div` ; pour `::details-content`, l'essai n'a rien prouvé, parce que la mesure par `getComputedStyle` y rend toujours 1. Safari n'a pas été essayé. Sans prise en charge, la règle est ignorée et le contenu s'affiche d'un coup, comme aujourd'hui.

La classe dépend de l'attribut `open`, pas de l'état React : `toggle` arrive après l'ouverture, et une classe posée à ce moment ferait voir le contenu, puis le ferait disparaître et revenir.

### D4. L'appui dans `buttonVariants`

La base reçoit `active:not-disabled:not-aria-disabled:scale-[0.98]` ; les quatre tailles `icon*` prennent 0,92, la valeur du bouton Importer. `not-aria-disabled` couvre les liens d'`ActionLink`, pour qui `:disabled` n'existe pas. Dans `calendar.tsx`, `button_previous` et `button_next` ne portent qu'un chevron mais n'ont pas de taille `icon*` : ils ajoutent `active:not-disabled:not-aria-disabled:scale-92`, et `cn()` retire alors la classe à 0,98. Une flèche sans mois à montrer est en `aria-disabled` et ne bouge pas. Les jours, qui portent un nombre, suivent la base à 0,98. « Ajouter une ligne » (`line-players.tsx`), un `<button>` à part au contour pointillé, reçoit la même classe et `transition-[scale]` en `--dur-press`. `editor-save-bar.tsx` garde sa classe et son test : son appui vient du design et sa durée diffère.

Écarté : 0,97 partout. Les boutons pleine largeur (« Entrer », la feuille) perdraient plus de 10 px de large à 390 px.

### D5. La pastille

`badgeVariants` gagne `transition-[background-color,color] duration-(--dur-swap) ease-[ease]`. La pastille reste le même nœud d'un état à l'autre, donc la transition suffit.

### D6. Pas d'ADR

Aucun nouveau motif d'architecture, aucune dépendance. `DESIGN.md`, « Mouvement », consigne les trois ajouts sous une ligne qui les distingue des reprises du design.

## Risks / Trade-offs

- [Le contenu qui suit saute toujours d'un coup] → accepté : l'entrée adoucit l'arrivée du contenu, pas le décalage. Animer la hauteur demanderait de changer la règle de `DESIGN.md`.
- [Import déjà lu quand sa ligne s'affiche pour la première fois, juste après l'envoi] → la ligne entière arrive d'un coup, comme aujourd'hui : la page n'a jamais montré cet import en attente.
- [Safari, le navigateur des iPhone du groupe, non essayé] → à vérifier sur un vrai iPhone ; au pire, « Distances » s'ouvre comme aujourd'hui.
- [jsdom ne calcule ni animation ni média] → les tests vérifient les classes, l'identité des nœuds et le texte d'`app.css` ; le mouvement se mesure dans le navigateur.
- [Le script du skill `verify-golf-handicaps` ne peut pas prouver un mouvement : il relâche aussitôt l'appui, refuse un bouton désactivé, attend 400 ms de calme avant de capturer et ne trouve pas le `<summary>` par rôle et nom] → la passe mesure l'appui et les entrées par un script jetable, branché sur le même Chrome (tâche 7.3). Essai fait dans Chromium 159 : `getComputedStyle` y rend l'échelle pendant l'appui, `none` sur un bouton désactivé, et l'opacité de `::details-content` à chaque ouverture. Ajouter ces commandes au skill serait un autre changement.
- [`virtual-match` touche aussi `ROADMAP.md` et `CHANGELOG.md`] → conflit de texte simple ; aucun composant commun modifié. Ses boutons prendront l'appui d'eux-mêmes.

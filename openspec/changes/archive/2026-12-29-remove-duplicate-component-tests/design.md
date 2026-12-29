# Design : retirer les tests de composants et de `lib` en double

## Context

Voir `proposal.md` pour le besoin. Le changement entier a été essayé dans une copie du dépôt, hors de l'arbre de travail :

| Mesure | Avant | Après, à l'essai |
| ------ | ----- | ----- |
| Tests Vitest (85 fichiers) | 1379 | 1341 |
| Instructions, fonctions et branches couvertes | 7285 sur 8253 | 7285, les mêmes |
| Lignes de `resources/js`, tests et aides | | 288 ajoutées, 662 retirées |

`vp check` et jscpd n'ont rien à redire. Une ligne reste couverte même si plus rien ne vérifie son résultat : la preuve d'un retrait est donc la mutation, pas la couverture.

### Mutations jouées sur la suite réduite

| Constat | Mutation | Test gardé qui rougit |
| ------- | -------- | --------------------- |
| L17-2 | un élément rendu avant `{children}` dans `main` | « puts the top row first in main » |
| L18-4 | `online: true` à la place de `navigator.onLine` (`offline.ts`) | **seulement** le nouveau test « is offline from the start… » |
| L19-5 | seul `post` compte comme une écriture (`prefetch.ts`) | « flushes before the new page of a write is rendered » |
| L19-7 | un cas retiré de `round-checks.json` | « has the 20 cases of the shared table » |
| L20-1 | `'/rounds': ['/courses']` ajouté ; `'/handicaps': ['/strokes']` retiré | les cas `/courses` et `/strokes` du premier tableau |
| L20-2 | `prose`, puis `num-36`, retiré de `utils.ts` | « keeps a text colour beside each text style… » |
| L20-4 | morceau de la page Importer jamais chargé | « loads the chunk of the import page » |
| L23-3 | `aria-label` retiré du lien d'un onglet (`nav-link.tsx`) | « lists the four tabs then Importer… » |
| L23-4 | onglet Coups ajouté à `TABS` | « lists the four tabs then Importer… » et le cas gardé |
| L23-5, L35-4 | autre `cacheFor` dans le préchargement | les tests « prefetch » d'`app-nav` |
| L23-7 | `text-xs` à la place de `text-section` | « writes the line in Geist Mono 11 px, grey » |
| L24-4 | « À régler » trié comme « Confirmés » | les cas `difficulty` et `recent` |
| L25-1 | une ligne de règle rendue dans le lien | « renders none of the seven rule lines » |
| L26-1 | largeur d'un segment sans `%` | « grows the segments from 0… » et `motion.test.tsx` |
| L28-2 | un 503 pris pour un refus | « is failed on a 503 », `fetch-write.test.ts` |
| L28-2 | pas de nouvel essai après un échec | « … on a network error and tries again 5 s later » |
| L28-3 | garde de `flush()` retirée | trois tests de « correction sent again after a failed save » |
| L28-4 | le bloc ne s'ouvre jamais seul | « opens when a distance becomes invalid… » et « leaves the cells open with the page… » |
| L29-2 | messages regroupés comptés à la place des problèmes ; séparateur changé | « lists the remaining messages under the name « Problèmes » » |
| L30-1 | libellé sans « … » ; « Créer » jamais désactivé | « keeps the wait then the refusal… » ; « disables both « Créer »… » |
| L30-3 | refus sans `role="alert"` ; liste qui revient à « Choisir un joueur » | « keeps the wait then the refusal… » ; le test gardé, **et lui seul** |
| L30-4 | repère de l'IA retiré | « shows « Carte lue par l’IA… » » |
| L32-1 | joueur retiré par `roundId` | **seulement** « removes Manu by his pill, and keeps Sean… » |
| L32-5 | double bogey à partir de +3 | **seulement** le cas 6 sur un par 4 |
| L32-6 | bouton à icône `aria-label="Ignorer"` | « says « Gab (18 nov.)… » » |
| L34-10 | `paused={false}` | « freezes the orb when reduced motion is requested » |
| L35-1 | délai de l'index à 0 | « clears the swap of the index when unmounted before 140 ms » |
| L36-2 | `--color-rule` à la valeur d'`ink-3` | « keeps the exception color-rule/color-bg at 1.34:1… » |
| L36-5 | `--color-paper: #ffffff;` ajouté à `tokens.css` (jouée après coup, `settle-duplicate-component-tests-trim`) | « classifies every colour token of tokens.css… », `theme-contrast.test.ts` |
| L36-7, L35-3 | valeur changée dans `reveal`, `truncate-x` et le bloc du mouvement réduit | le test de chaque feuille |
| L36-11 | visite sans réponse prise pour acceptée | les cas `lose()` et `interrupt()` de `writeCallbacks` |
| X-tests-ts-10 | message du service worker ignoré ; `offline` non écouté | `offline.test.tsx` ; `offline-banner.test.tsx` |
| X-tests-ts-16 | page qui ne suit pas le parcours ouvert, ou suivie sans être gardée | « stays on page 3 when… », deux cas |
| X-tests-ts-16 | titre demandé après chaque succès | « keeps the refused row above page 3… » |
| X-tests-ts-17 | `--color-bar` déplacé dans `:root` | **seulement** la ligne `color-bar` gardée |
| X-tests-ts-17 | `--color-accent` changé ; `--color-ink-soft` assombri | `theme-tokens.test.ts` ; les paires aussi pour le second |
| X-tests-ts-17 | un coefficient du convertisseur changé | `destructive`, `color-ink-3` et trois ratios |

## Goals / Non-Goals

**Goals :**

- Un comportement se prouve à un seul endroit, le plus proche de l'usage.
- Une aide de test a une seule copie, et chaque fichier passe seul avec `make test-frontend FILES=…`.

**Non-Goals :**

- Réduire la durée de la suite.
- Atteindre les 412 lignes estimées par l'issue : la preuve d'abord, le compte ensuite.

## Decisions

### D1. La mutation décide, pas la ressemblance

Un test part seulement si un voisin gardé rougit sous la mutation qu'il attrape, comme l'issue le demande. L'apply rejoue les mutations du tableau. Si un voisin reste vert, le test reste et le compte rendu le dit. L36-1 et X-tests-ts-2 font exception : ces deux tests comparent une constante du fichier de test à sa copie, aucune mutation du code ne les rougit, ils partent donc sans voisin.

X-tests-ts-16 retire un cas que la tâche 1.2 de `unify-courses-list-state` demandait nommément. L'issue le propose et le réserve au mainteneur ; son étiquette `factory` l'approuve, et les deux cas « stays on page 3 when… » partent du même état.

### D2. Trois jetons et les alias restent en hexadécimal (X-tests-ts-17)

`theme-tokens.test.ts` fixe déjà la valeur OKLCH de chaque jeton, mais lit le fichier entier. `palette.ts` ne lit que `@theme static`, là où Tailwind crée les classes. Un jeton d'une paire ou d'une exception qui en sort lève une erreur ; `color-rule-soft`, `color-bar` et `color-ink-3` n'ont ni l'une ni l'autre, donc leur ligne hexadécimale est leur seule garde. Les alias `background`, `destructive` et `ring` prouvent le convertisseur. L'issue en comptait cinq ; deux sont partis depuis.

Autre choix : un seul jeton témoin. Écarté, il laisserait sortir les deux autres sans bruit.

### D3. L'aide « hors ligne » sert à deux fichiers (X-tests-ts-10)

`resources/js/tests/offline.ts` porte `installBrowser()`, qui pose un appareil en ligne et un service worker muet et rend la fonction qui les retire, puis `browser(event)`, `workerMessage(data)` et `servedFromCache(url, storedAt)`. Le module ne connaît pas `lib/offline.ts` : `offline.test.tsx` recharge ce dernier à chaque test.

Le gain n'est pas en lignes, à peu près nul à l'essai. Il est ailleurs : la forme du message `served-from-cache` n'est plus écrite qu'une fois dans les tests de la page. `network()` d'`app-layout.test.tsx` reste, car elle ne pose ni `navigator.onLine` ni service worker.

### D4. Le repère de l'orbe vit dans `setup.ts` (L30-6)

Un `vi.mock` posé dans un fichier de `setupFiles` vaut pour tous les fichiers de test. `pending.test.tsx` garde le sien, qui le remplace, parce qu'il lit les réglages passés à l'orbe. `setup.ts` n'est pas un fichier `.tsx` : le repère s'écrit avec `createElement`. Aucun test ne se sert de la vraie orbe.

### D5. Où vivent les autres aides

- `tests/answers.ts` : `json(status, body)` et `deferred()`. `fetch-write.test.ts` s'en sert sans avoir de photo, d'où un module à part.
- `tests/photos.ts` : les clés, les heures, `DISABLED`, `enqueueAt()`, `keys()` et `diskFailure()`. Les fonctions reçoivent la file, car chaque test en charge une neuve. Le contenu d'une photo vaut son heure par défaut, ce que fait `photo-sync.test.tsx`.
- `tests/css.ts` : `declarations(block)`, la version de `touch-styles.test.ts`, qui ignore les commentaires ; le bloc ne doit pas contenir de règle imbriquée. `selectorsOf()` n'a plus qu'un usage et reste où elle est.

### D6. Un test faux se corrige

- L18-4 : le test retiré attendait l'état par défaut du module, donc ne prouvait pas la lecture de `navigator.onLine`. Son remplaçant ouvre l'application sans réseau.
- L32-1, L32-2 : la mutation annoncée ne rougissait rien, car Gab et Manu viennent de deux rounds. Le test retire maintenant Manu quand Sean est choisi dans le même round, et le paramètre `chosen` sert enfin.
- L32-5 : 6 sur un par 4 remplace 9 ; 7 reste, c'est le littéral de la spec.

`MAXIMILIEN` part (L36-8) : le scénario « Index au bord droit » parle d'une largeur que jsdom ne mesure pas.

### D7. Un compte pour la table partagée, un outil jetable pour la couverture (L19-7)

Le test PHP a remplacé sa liste de noms par `toHaveCount(20)` (issue 95, D6) ; le test TypeScript fait pareil. Un cas perdu rougit des deux côtés. Un cas remplacé par un autre ne rougit plus rien : c'est un geste voulu, visible dans le diff de la table.

La couverture se compare comme dans `remove-duplicate-page-tests` (design D5 de ce changement archivé), avec un outil installé hors du projet.

### D8. Pas d'ADR ni de passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte ne change : il n'y a rien à voir à l'écran, ni dans la carte du skill `verify-golf-handicaps`.

## Risks / Trade-offs

- [Un retrait enlève la seule preuve d'une règle] → mutation rejouée avant chaque retrait (D1), couverture comparée point par point.
- [Le repère de l'orbe, posé partout, cache un défaut de la vraie] → jsdom ne la dessinait déjà pas ; ses réglages restent prouvés par `pending.test.tsx`.
- [Une aide partagée fausse casse beaucoup de tests d'un coup] → elle échoue bruyamment, et les mutations de L36-7 et de X-tests-ts-10 prouvent qu'elle ne rend pas les tests muets.
- [Une mutation oubliée dans le code] → elle s'essaie seule, se retire aussitôt, et chaque section finit par un `git status` sans fichier de production.

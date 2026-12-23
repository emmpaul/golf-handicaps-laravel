# Design : cinq passes de finition sur téléphone

## Context

Voir `proposal.md` pour le besoin. Les constats viennent d'un passage des skills fait pendant la proposition, dans Chrome sans interface, sur les assets compilés de `main` et la base locale.

Au chargement, en Slow 4G, cache coupé, à 390 et 1440 px, douze pages n'ont aucun décalage, sauf `/handicaps`. Le reste arrive après un geste :

| Où | Ce qui bouge | Mesure à 390 px | Cause |
| --- | --- | --- | --- |
| Handicaps | tout ce qui suit le graphique | 489 px | `scoringStats` différée, rien à sa place en attendant |
| Hors ligne | toute la page | 51 px | `OfflineBanner` dans le flux de `main` |
| Éditeur, « Enregistrer » | le bouton | 30 px vers le haut | `Pending` sous le bouton, dans une barre collée en bas |
| Feuille « Supprimer ce round ? » | les deux boutons | 30 px vers le haut | `Pending` en dernier, feuille ancrée en bas |
| Joueurs, « Ajouter » | toute la liste | 26 px, puis 24 | `Pending` puis refus insérés sous le champ |
| Parcours, « Enregistrer » | liens et parcours suivants | 26 px, puis 24 | idem |
| Connexion | « Entrer » | 26 px | refus inséré entre le champ et le bouton |

Lus dans le code, non mesurés : la feuille de suppression d'un import, qui met « Annuler » avant « Supprimer » contre la spec ; l'envoi d'une photo ; la relance d'une lecture ; la création d'un joueur depuis une ligne ; la barre de défilement d'ordinateur, que le Chrome d'essai masque.

Autres constats :

- **Noms rognés** : `truncate` pose `overflow: hidden` sur des styles d'interlignage 1. Comparées pixel à pixel, les captures avec et sans rognage diffèrent sur Accueil, Rounds, page d'un round, Handicaps, Coups et éditeur. `pages/rounds/index.tsx` le contourne déjà par `-mb-0.5 pb-0.5`, sans suffire.
- **Cibles** : croix d'un alias 24 × 24 px, « Modifier » 32, lien de rating de Coups 32, d'un round 16, liens de Parcours 40, sélecteur de mode 42.
- **Durées** : `transition-[…,scale] duration-(--dur-swap)` donne 300 ms à l'appui de l'onglet de joueur et d'« Enregistrer ». La spec dit 150.
- **Déjà bon** : reflet au toucher retiré par Tailwind, champs à 16 px, `dvh`, zones sûres, `theme-color`, polices de repli.
- **STATS** : `PlayerScoringStats::get()` prend 1,5 ms et une requête pour 21 à 23 rounds.

## Goals / Non-Goals

**Goals :**

- Corriger chaque cause une fois, dans la primitive ou l'utilitaire partagé.
- Garder au repos les mesures de la maquette, sauf celles que D4 et D7 citent.

**Non-Goals :**

- Masquer un décalage par un fondu ou un squelette.
- Un test automatique de mise en page : jsdom ne met rien en page.

## Decisions

### D1. L'ordre et la frontière entre les passes

Une section de tâches par skill, dans l'ordre demandé. Chaque section commence par relire le skill sur le code laissé par la précédente. Un constat nouveau qu'un scénario des deltas couvre se corrige dans la section. Tout autre constat va dans le compte rendu, sans code : c'est au mainteneur de l'ajouter au périmètre.

`review-animations` interdit son appel par un agent (`disable-model-invocation`) : lire `SKILL.md` et `STANDARDS.md` dans `~/.claude/skills/review-animations/`.

### D2. `truncate-x` coupe en largeur seulement

Utilitaire d'`app.css` : `overflow-x: clip; overflow-y: visible; text-overflow: ellipsis; white-space: nowrap`. Il remplace les dix `truncate` de `resources/js`, et `-mb-0.5 pb-0.5` disparaît de la page Rounds. Essayé dans la page : plus aucun nom rogné sur les six pages, et « … » reste.

`base.css` emploie déjà `overflow-x: clip` : la prise en charge des navigateurs ne change pas. `clip` et non `hidden`, parce que `hidden` sur un axe transforme `visible` en `auto` sur l'autre.

Écarté : redéfinir `truncate`, dont Tailwind émettrait aussi sa version ; un interlignage plus grand, qui changerait l'échelle de la maquette.

### D3. STATS avec la page

`Inertia::defer(…)` devient une simple fermeture, comme `history`. La page passe de 4 à 5 requêtes ; une visite partielle qui ne demande pas `scoringStats` ne la calcule pas. Côté React, la prop n'est plus facultative.

Écarté : un squelette, dont la hauteur dépend de la ligne « Eagle ou mieux » et du nombre de pars, donc de la donnée attendue ; STATS sous la liste des rounds, contraire à la maquette.

Ceci remplace la partie « différée » de D13 de `visual-redesign`, prise sans mesure. Pas d'ADR : aucun motif nouveau.

### D4. `FormStatus` réserve une ligne

`components/form-status.tsx` rend un bloc `min-h-6` (24 px : une orbe de 20 px, ou une ligne de 18 px) qui contient `Pending`, toujours monté pour VoiceOver, et le refus (`role="alert"`, avec son `id`) quand rien n'attend. Il prend la place d'une marge existante :

| Endroit | Place | Effet au repos |
| --- | --- | --- |
| Ajout d'un joueur | remplace les 24 px avant la liste | aucun |
| Envoi d'une photo | pris dans les 30 px avant la section suivante | aucun |
| Feuilles | entre le texte et les boutons, remplace `mb-2` | feuille un peu plus haute |
| Connexion | entre le champ et « Entrer » (16 px aujourd'hui) | + 8 px |
| Formulaires d'un joueur ouvert | sous chaque champ | + 16 px chacun |
| Ligne de l'éditeur, « Créer » | sous le champ | + 20 px |
| Rating d'un parcours | entre la saisie et les liens | + 18 px par parcours |
| Import en échec | bas de la ligne | + 8 px |

`InlineForm` porte le bloc, et ses appelants perdent leur marge. Deux refus de rating à la fois prennent deux lignes : la place grandit, comme la spec le permet.

Dans la feuille d'un import, « Supprimer » passe avant « Annuler », comme la spec « Feuille de confirmation » le demande déjà. Le focus initial reste sur « Annuler ».

`EditorSaveBar` n'a pas besoin de place réservée : `Pending` passe au-dessus du bouton, là où s'affichent les problèmes, absents pendant un envoi. La barre est ancrée en bas, donc elle grandit vers le haut et le bouton ne bouge pas.

Écarté : l'attente dans le bouton, trop étroit pour « Enregistrement du joueur… » ; un bloc en position absolue, qui recouvrirait la suite dès qu'un refus fait deux lignes.

### D5. Bandeau hors ligne flottant

`OfflineBanner` reste monté dans `main`, avec sa région `role="status"`. Visible, il devient `fixed`, centré dans la colonne, marges de `--gutter`, `pointer-events-none`, `z-(--z-sticky-nav)`, avec les couleurs actuelles et `shadow-float`. Son bas est à `calc(100px + var(--safe-bottom))` avec la barre d'onglets (elle finit à 88 px), et à `calc(168px + var(--safe-bottom))` dans l'éditeur, au-dessus d'une barre d'enregistrement de trois lignes de problèmes. Le layout lui passe `chrome`. `-order-1` de la rangée du haut disparaît, puisqu'il ne servait qu'au bandeau.

`main` porte un `transform` pendant et après l'entrée de page (`translateY(0)`), ce qui en fait le bloc conteneur d'un descendant `fixed`. Le bandeau visible se monte donc hors de `main`, à côté d'`AppNav`.

Écarté : en haut de l'écran, où il recouvrirait le lien de retour et le toast.

### D6. Barre de défilement

`scrollbar-gutter: stable` sur `html`. Sans effet là où les barres flottent sur la page, donc sur téléphone.

### D7. Zone de toucher

Utilitaire `touch-target` d'`app.css` : `position: relative` et un `::after` transparent, centré, haut de 44 px au moins et large de 44 px au moins. Il va sur la croix d'un alias, « Modifier », les deux liens de rating et `COURSE_LINK`. Les radios du sélecteur de mode débordent de 1 px en haut et en bas, sans utilitaire.

Pour que deux zones ne se recouvrent pas, l'écart vertical entre rangées passe à 12 px pour les alias (32 + 12 = 44) et à 4 px pour les liens d'un parcours (40 + 4 = 44). Il ne se voit que si les rangées passent à la ligne.

Écarté : des alias de 44 px de haut, contraires à la spec `players` (32 px).

### D8. Règles tactiles globales

Dans `base.css` :

- `touch-action: manipulation` sur `a, button, input, select, summary, label` ;
- `user-select: none` et `-webkit-touch-callout: none` sur `button, summary, label:has(input), nav[aria-label='Sections'] a`. Les autres liens portent du contenu et restent sélectionnables.

Dans `app.css`, `@custom-variant hover` exige `(hover: hover) and (pointer: fine)` : tous les `hover:` existants suivent.

Les champs de nom reçoivent `autoCorrect="off"` et `spellCheck={false}`, par une constante `NAME_FIELD` de `lib/utils.ts`.

### D9. Durées et fermetures

- Onglet de joueur et « Enregistrer » : une transition par propriété, comme `AppNav`. Couleurs en `--dur-swap`, `scale` en `--dur-press`. Tuile d'import : fond en 200 ms, `scale` en `--dur-press`.
- Feuille et voile : `data-ending-style:duration-(--dur-fade)`.
- Calendrier : les images clés `animate-in` et `animate-out` laissent place à une transition d'`opacity` et de `scale` entre `data-starting-style` et `data-ending-style`, comme la feuille. Une transition repart de l'état du moment ; une image clé repart du début. Le glissement de 8 px disparaît : l'échelle depuis le déclencheur dit déjà d'où il vient.

### D10. Appui des éléments restants

Utilitaire `press-dim` : `transition: opacity var(--dur-press) ease`, et opacité 0,6 sur `:active` hors désactivé. Il entre dans `ACTION_LINK`, `TITLE_LINK` et `COURSE_LINK`, puis sur les liens et contrôles que la spec cite. La valeur est celle des lignes de liste : un seul langage pour ce qui n'a pas de fond.

Une ligne de la page Coups se désactive par sa case : `has-disabled:opacity-*` ne suffit pas, donc `press-dim` ne se pose que si la case est active.

### D11. Preuves

Les tests vérifient les classes, l'ordre des nœuds, les attributs et le texte des feuilles de style, comme `reveal.test.ts`. La géométrie se mesure par un script jetable sous `reports/`, non versionné, avec les mêmes gestes avant et après chaque section.

**Ce script ne doit rien écrire en base.** Une requête retenue par `page.route` part au serveur si le script plante : c'est arrivé pendant la proposition, et deux lignes ont dû être remises en place. Le blocage se fait donc dans la page, par `addInitScript` : `XMLHttpRequest.prototype.send` et `fetch` ne laissent passer que `GET`. Un refus se simule en remplaçant `props.errors` dans la réponse d'une page.

## Risks / Trade-offs

- [`virtual-match` touche `round-scorecard`, `net-leaderboard` et `strokes-planner`] → conflits d'une ligne (`truncate` devenu `truncate-x`). Ses nouveaux noms coupés devront prendre `truncate-x`.
- [La page Parcours s'allonge de 18 px par parcours, soit 450 px pour 25] → accepté : une rating retirée par erreur coûte plus cher, « Retirer la rating » n'a pas de confirmation.
- [La pilule hors ligne recouvre 35 px de contenu au-dessus de la barre d'onglets] → accepté : elle laisse passer les touchers, et la page défile dessous.
- [Quatre lignes de problèmes à 320 px passeraient sous la pilule] → accepté : hors ligne et quatre lignes à la fois, et le bouton reste lisible.
- [Double toucher, appui long, correction du clavier, survol collé : Chrome sans interface ne les reproduit pas] → les tests prouvent les règles, un vrai iPhone prouve l'effet. À la charge du mainteneur, noté dans `ROADMAP.md`.
- [`scrollbar-gutter` invisible avec `make browser`, qui masque les barres] → le mesurer dans un Chrome lancé à part, sans `--hide-scrollbars`.

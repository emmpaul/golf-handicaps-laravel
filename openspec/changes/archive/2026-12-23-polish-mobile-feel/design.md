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
| Vérification d'un import, sauvegarde automatique | tout l'éditeur | 19 px à l'échec ; à 320 px, 19 à l'envoi et 38,5 à l'échec | l'état partage la rangée du repère IA, qui passe à la ligne |

Lus dans le code, non mesurés : la feuille de suppression d'un import, qui met « Annuler » avant « Supprimer » contre la spec ; l'envoi d'une photo ; la relance d'une lecture ; la création d'un joueur depuis une ligne ; « Envoi de N photos… », inséré sous les photos en attente, qui descend « IMPORTS » d'environ 32 px au retour du réseau ; la barre de défilement d'ordinateur, que le Chrome d'essai masque.

La barre d'enregistrement de l'éditeur est `sticky`, pas fixe. Page défilée jusqu'en bas sur téléphone, elle remonte à sa place dans le flux, 152 px au-dessus du bas de l'écran : 108 px de marge de `main` et 44 px de ligne de version. Ce qui la concerne se juge donc dans les deux positions.

Autres constats :

- **Noms rognés** : `truncate` pose `overflow: hidden` sur des styles d'interlignage 1. Comparées pixel à pixel, les captures avec et sans rognage diffèrent sur Accueil, Rounds, page d'un round, Handicaps, Coups et éditeur. `pages/rounds/index.tsx` le contourne déjà par `-mb-0.5 pb-0.5`, sans suffire.
- **Cibles** : croix d'un alias 24 × 24 px, « Modifier » 32, lien de rating de Coups 32, d'un round 16, liens de Parcours 40, sélecteur de mode 42. Lu dans le code, non mesuré : « Voir le round existant », seul dans son paragraphe de l'éditeur, 19,5 px ; les deux flèches du calendrier, 40 × 40 px à 320 px de large, 44 dès 348 (`--cell-size`, fixée par `date-field.tsx`).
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

Deux règles visent plus que les éléments nommés par leurs scénarios : la zone de toucher vaut pour tout lien ou bouton (« Zone de toucher plus grande que le dessin »), l'appui à l'opacité 0,6 pour tout lien texte (« Appui sur les boutons »). Un lien ou un bouton relevé en 3.1, ou un lien texte relevé en 5.1, qui y manque se corrige donc dans la section, avec son test, même si D7 ou D10 ne le cite pas.

Le changement est mené par `make pipeline`, dont les sessions ne chargent aucun skill personnel (ADR 0017). « Relire le skill » veut donc dire lire son fichier : `~/.claude/skills/<nom>/SKILL.md`, et aussi `STANDARDS.md` pour `review-animations`. Un fichier absent bloque la section.

### D2. `truncate-x` coupe en largeur seulement

Utilitaire d'`app.css` : `overflow-x: clip; overflow-y: visible; text-overflow: ellipsis; white-space: nowrap`. Il remplace les dix `truncate` de `resources/js`, et `-mb-0.5 pb-0.5` disparaît de la page Rounds. Essayé dans la page : « … » reste, et plus aucun nom n'est rogné par sa propre boîte. Seule la carte de score demande une correction de plus, décrite ci-dessous.

`base.css` emploie déjà `overflow-x: clip` : la prise en charge des navigateurs ne change pas. `clip` et non `hidden`, parce que `hidden` sur un axe transforme `visible` en `auto` sur l'autre.

`clip` ne crée pas de conteneur de défilement, donc ne remet pas à zéro la largeur minimale d'un enfant flex. Mesuré dans Chromium, rangée de 200 px : 184 px avec `hidden`, 344,75 px avec `clip`, 184 px avec `clip` et `min-width: 0`. Chaque `truncate-x` enfant d'une rangée flex porte donc aussi `min-w-0`. Il manque à cinq endroits : les deux noms de `home.tsx`, celui de `net-leaderboard.tsx` et les deux de `strokes-planner.tsx`. Les cinq autres l'ont déjà, ou tiennent leur largeur d'une colonne, d'une cellule ou de `max-w-full`.

Sur la carte de score, le cadre défilant de `RoundScorecard` rogne à son tour : `overflow-x-auto` donne `overflow-y: auto`, et la rangée d'en-tête, d'interlignage 1, touche son bord haut. Ce cadre reçoit donc `-mt-1 pt-1` : 4 px pour l'accent, repris par la marge négative. Rendu dans Chromium avec Geist Mono 500 : « ÉLOÏS » et « ZOÉ » rognés sans ces classes, entiers avec elles, et la carte garde son `y`. C'est le seul des dix noms placé dans un cadre qui défile : la rangée de noms de l'éditeur est `sticky` dans la page, sans cadre.

Écarté : redéfinir `truncate`, dont Tailwind émettrait aussi sa version ; un interlignage plus grand, qui changerait l'échelle de la maquette.

### D3. STATS avec la page

`Inertia::defer(…)` devient une simple fermeture, comme `history`. La page passe de 4 à 5 requêtes ; une visite partielle qui ne demande pas `scoringStats` ne la calcule pas. Le serveur envoie toujours la prop.

Côté React, elle reste facultative dans le type de la page et `scoringStats ?? null` est gardé, avec le commentaire « absente d'une copie hors ligne gardée avant ce changement ». Le cache `pages` de `public/sw.js` n'est pas vidé au déploiement, et ses anciennes copies n'ont pas cette prop : elle était différée, et une visite partielle n'est pas gardée. Sans `?? null`, `StatsBlock` lirait `stats.classes` sur `undefined` et la page planterait hors ligne. Une telle copie s'affiche sans bloc STATS jusqu'à la prochaine visite en ligne, qui la remplace ; le scénario « Page relue hors ligne » vise les copies gardées depuis ce changement.

Écarté : vider le cache `pages` au déploiement, qui retirerait toutes les pages hors ligne pour une seule prop ; un squelette, dont la hauteur dépend de la ligne « Eagle ou mieux » et du nombre de pars, donc de la donnée attendue ; STATS sous la liste des rounds, contraire à la maquette.

Ceci remplace la partie « différée » de D13 de `visual-redesign`, prise sans mesure. Pas d'ADR : aucun motif nouveau.

### D4. `FormStatus` réserve une ligne

`components/form-status.tsx` rend un bloc `min-h-6` (24 px : une orbe de 20 px, ou une ligne de 18 px) qui contient `Pending`, toujours monté pour VoiceOver, et le refus (`role="alert"`, avec son `id`) quand rien n'attend. Il prend la place d'une marge existante :

| Endroit | Place | Effet au repos |
| --- | --- | --- |
| Ajout d'un joueur | remplace les 24 px avant la liste | aucun |
| Envoi d'une photo | pris dans les 30 px avant la section suivante | aucun |
| Photos en attente d'envoi | sous leur liste, pris dans les 30 px avant la section suivante | aucun |
| Feuilles | entre le texte et les boutons, remplace `mb-2` | feuille un peu plus haute |
| Connexion | entre le champ et « Entrer » (16 px aujourd'hui) | + 8 px |
| Formulaires d'un joueur ouvert | sous chaque champ | + 16 px chacun |
| Ligne de l'éditeur, « Créer » | sous le champ | + 20 px |
| Rating d'un parcours | entre la saisie et les liens | + 18 px par parcours |
| Import en échec | bas de la ligne | + 8 px |
| Sauvegarde automatique d'un import | sa propre ligne, sous le repère IA | + 24 px sous le repère, aucun sans repère |
| Barre d'enregistrement de l'éditeur | au-dessus du bouton, rangée partagée avec les problèmes | + 34 px sans problème, + 7 px avec une ligne |

`InlineForm` porte le bloc, et ses appelants perdent leur marge. Deux refus de rating à la fois prennent deux lignes : la place grandit, comme la spec le permet.

Dans la feuille d'un import, « Supprimer » passe avant « Annuler », comme la spec « Feuille de confirmation » le demande déjà. Le focus initial reste sur « Annuler ».

Sous les photos en attente, le bloc est là tant que la section est affichée, avec une marge basse de −24 px : l'écart de 30 px avant « IMPORTS » ne change pas. Il remplace le `mt-3` posé au moment de l'envoi. La liste ne bouge que lorsqu'une photo quitte la section.

`EditorSaveBar` garde au-dessus du bouton une rangée `min-h-6` toujours présente. Elle montre les problèmes ou l'attente, jamais les deux. Pendant `saving`, c'est l'attente seule : les cases restent modifiables, donc un problème peut apparaître en plein envoi, et il s'affiche à la fin de l'attente. Sans cette place, le bouton ne tiendrait que barre collée ; en bas de page, `Pending` le pousserait de 30 px vers le bas. `Pending` y est monté en permanence, comme dans `FormStatus`.

L'état de la sauvegarde automatique (`autosave-status`) n'emploie pas `FormStatus` : il garde sa région `role="status"` toujours montée, son style et ses textes. Il quitte la rangée qu'il partage avec « Carte lue par l’IA, vérifie chaque case » pour une ligne à lui, `min-h-5`, 4 px dessous. Seul, chaque texte tient sur une ligne à 320 px ; le plus long est « Modifications non enregistrées ». Sans réseau, l'envoi est retenté 5 s après chaque échec : dans la rangée partagée, l'éditeur descend et remonte à chaque essai, pendant la saisie. Sans repère IA (import en échec), la ligne prend la place de la rangée actuelle.

Écarté : l'attente dans le bouton, trop étroit pour « Enregistrement du joueur… » ; un bloc en position absolue, qui recouvrirait la suite dès qu'un refus fait deux lignes.

### D5. Bandeau hors ligne flottant

L'annonce et le dessin sont deux éléments d'`offline-banner.tsx`, qui lisent le même état et donnent le même texte :

- `OfflineStatus`, l'annonce : une seule région `role="status"`, toujours `sr-only`, vide en ligne. `AppLayout` la monte hors de `main`, au même endroit pour les deux valeurs de `chrome`. Inertia garde le layout monté d'une visite à l'autre : c'est donc le même nœud de Rounds à l'éditeur et au retour. Une région insérée déjà remplie ne serait pas toujours annoncée par VoiceOver.
- `OfflinePill`, le dessin : rendu seulement hors ligne, `aria-hidden`, sans rôle. Une pilule centrée dans la colonne, marges de `--gutter`, `pointer-events-none`, avec les couleurs actuelles et `shadow-float`.

La prop `chrome` d'`OfflinePill` choisit son ancrage :

- `nav` : montée par le layout hors de `main`, à côté d'`AppNav`. `fixed`, `z-(--z-sticky-nav)`, bas à `calc(100px + var(--safe-bottom))` ; la barre d'onglets finit à 88 px.
- `editor` : montée par `EditorSaveBar`, et pas par le layout. `absolute bottom-full` : la pilule est posée sur le bord haut de la barre, hors flux, et la suit collée ou non, quel que soit le nombre de lignes de problèmes. Les trois pages en `chrome="editor"` (nouveau round, modification, vérification d'un import) affichent toujours cette barre.

`main` porte un `transform` pendant et après l'entrée de page (`translateY(0)`), ce qui en fait le bloc conteneur d'un descendant `fixed` : d'où la place hors de `main` avec la barre d'onglets. Dans l'éditeur, le bloc conteneur est la barre, `sticky`, et ce `transform` ne change rien.

Page défilée jusqu'en bas sur téléphone, la ligne de version occupe la bande de 108 à 152 px au-dessus du bas de l'écran. La pilule va de 100 à 135 px, ou à 152 px sur deux lignes : elle couvre cette ligne et rien d'autre. C'est accepté : la version ne sert pas hors ligne, son lien mène à GitHub, et elle se relit au retour du réseau. Le delta `app-shell` l'écrit à côté de « Bas de page atteignable », qui l'interdisait. Ce calcul suppose une ligne de 44 px. Elle ne les fait aujourd'hui que sous 768 px (`max-md:min-h-11`) ; au-dessus, téléphone en paysage compris, elle en fait 11, et la pilule couvrirait la fin du contenu. `AppVersion` prend donc `min-h-11` à toute largeur.

Dans l'éditeur, la pilule suit la barre d'enregistrement, au-dessus de cette ligne, et ne la couvre pas. Page défilée jusqu'en bas, 24 px séparent la barre du dernier bloc (« Distances », ou l'avertissement de doublon) : la pilule en couvre le bas, environ 11 px, ou 28 px sur deux lignes. C'est accepté : les touchers passent au travers, et le bloc se relit au retour du réseau.

`-order-1` de la rangée du haut disparaît, puisqu'il ne servait qu'au bandeau.

Le scénario « Ombre » de `visual-theme` et `DESIGN.md` réservent l'ombre à la barre d'onglets, au bouton Importer et au toast. Le delta l'étend à la pilule, et au calendrier (`ui/popover.tsx`), qui la porte déjà. La liste reste fermée.

Écarté : une seule région qui serait aussi la pilule, donc démontée et recréée déjà remplie à l'entrée et à la sortie de l'éditeur ; en haut de l'écran, où il recouvrirait le lien de retour et le toast ; au-dessus de la ligne de version, où il couvrirait la fin du contenu, un round ou un joueur ; une marge basse plus grande hors ligne, qui changerait la hauteur de la page ; dans l'éditeur, une hauteur fixe depuis le bas de l'écran, qui tombe sur le bouton quand la page est défilée jusqu'en bas.

### D6. Barre de défilement

`scrollbar-gutter: stable` sur `html`. Sans effet là où les barres flottent sur la page, donc sur téléphone.

### D7. Zone de toucher

Utilitaire `touch-target` d'`app.css` : `position: relative` et un `::after` transparent, centré, haut de 44 px au moins et large de 44 px au moins. Il va sur la croix d'un alias, « Modifier » d'un joueur, les deux liens de rating, `COURSE_LINK`, « Voir le round existant » et les deux flèches du calendrier (`button_previous` et `button_next` de `ui/calendar.tsx`). Les deux radios du sélecteur de mode débordent de 1 px en haut et en bas, sans utilitaire : `inset-x-0 -inset-y-px` au lieu d'`inset-0`, soit 42 + 2 = 44, dans les 4 px de remplissage du cadre.

« Voir le round existant » déborde de 12,25 px de chaque côté ; « Enregistrer quand même » est 16 px plus bas, donc les deux zones ne se touchent pas. « Modifier » d'un round, « Supprimer », `ACTION_LINK`, `TITLE_LINK` et la ligne de version font déjà 44 px. « Saisie manuelle » d'un message d'import est écrit dans une phrase : la spec ne le vise pas. Elle ne vise pas non plus les jours du calendrier : ils font 44 px dès 348 px de large et se réduisent en dessous (40 px à 320), en sept colonnes jointives, pour que la semaine tienne dans l'écran.

Les flèches du calendrier suivent la même taille que les jours, mais rien ne les serre : à 320 px, leur zone déborde de 2 px de chaque côté, dans les 8 px de marge du calendrier et les 16 px qui les séparent des jours de la semaine. Entre elles, les listes du mois et de l'année sont centrées, à plus de 2 px. Leur dessin ne change pas. Pendant l'appui, la zone suit l'échelle 0,92 de la flèche, comme celle de tout bouton à icône seule. Ces deux listes ne sont ni des liens ni des boutons : la spec ne les vise pas. Le bouton « Fermer le message » du toast n'est pas dessiné au toucher (`sr-only` hors focus du clavier) : elle ne le vise pas non plus.

Pour que deux zones ne se recouvrent pas, l'écart vertical entre rangées passe à 12 px pour les alias (32 + 12 = 44) et à 4 px pour les liens d'un parcours (40 + 4 = 44). Pour les alias, `gap-y-3` va à la fois sur leur liste et sur la rangée qui contient « Alias », la liste et « Modifier » : quand les alias prennent toute la largeur, « Modifier » passe sous la dernière croix, à 6 px aujourd'hui. Cet écart ne se voit que si les rangées passent à la ligne.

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
- Calendrier : les images clés `animate-in` et `animate-out` laissent place à une transition d'`opacity` et de `scale` entre `data-starting-style` et `data-ending-style`, comme la feuille. Une transition repart de l'état du moment ; une image clé repart du début. Le glissement de 8 px disparaît : l'échelle depuis le déclencheur dit déjà d'où il vient. `ui/popover.tsx` était le seul à employer `tw-animate-css` et les variantes `data-open` et `data-closed` d'`app.css` : l'import, les deux `@custom-variant` avec leur commentaire, et la dépendance sont retirés (accord du mainteneur).

### D10. Appui des éléments restants

Utilitaire `press-dim` : `transition: opacity var(--dur-press) ease`, et opacité 0,6 sur `:active` hors désactivé. Il entre dans `ACTION_LINK`, `TITLE_LINK` et `COURSE_LINK`, puis va un par un sur les autres :

- rangée du haut : « Golf », le lien de retour, « Se déconnecter », « Modifier » et « Supprimer » d'un round ;
- page Joueurs : « Modifier » d'un joueur et la croix d'un alias ;
- liens de rating : `strokes-planner.tsx` et `rounds/show.tsx` ;
- « Comment l'index est calculé » (`ComputationLink`), « Voir le round existant » (`round-editor.tsx`), « Saisie manuelle » d'un message (`ManualEntryLink`, employé par trois messages) et la ligne de version quand elle est un lien (`AppVersion`) ;
- « Distances » et la ligne d'un joueur de la page Coups.

La liste vient d'une recherche de chaque `<a>`, `<Link>` et `<button>` de `resources/js`. Les deux photos qui ouvrent l'image en grand n'y sont pas : ce ne sont ni des liens texte ni des boutons. L'opacité est celle des lignes de liste : un seul langage pour ce qui n'a pas de fond.

`press-dim` ne va que sur un élément sans autre transition. Tailwind 4.3.3 émet `transition-[…]` après lui : `transition-property` perd `opacity`, et l'opacité saute. Un seul élément visé est dans ce cas, le `label` d'une position du sélecteur de mode. Il porte à la place, comme `AppNav`, une transition par propriété : `[transition:color_var(--dur-swap)_var(--ease-design),opacity_var(--dur-press)_ease] active:opacity-60`.

Une ligne de la page Coups se désactive par sa case : `has-disabled:opacity-*` ne suffit pas, donc `press-dim` ne se pose que si la case est active.

### D11. Preuves

Les tests vérifient les classes, l'ordre des nœuds, les attributs et le texte des feuilles de style, comme `reveal.test.ts`. La géométrie se mesure par un script jetable sous `reports/`, non versionné, avec les mêmes gestes avant et après chaque section.

**Ce script ne doit rien écrire en base.** Une requête retenue par `page.route` part au serveur si le script plante : c'est arrivé pendant la proposition, et deux lignes ont dû être remises en place. Le blocage se fait donc dans la page, par `addInitScript` : `XMLHttpRequest.prototype.send` et `fetch` ne laissent passer que `GET`. Un refus se simule en remplaçant `props.errors` dans la réponse d'une page. L'échec de la sauvegarde automatique se simule dans la page, par un `fetch` remplacé qui rejette le `PUT`.

Chaque section est faite par une session neuve : les mesures et les constats passent de l'une à l'autre par les deux fichiers de `reports/polish-mobile-feel/` que nomme l'en-tête de `tasks.md`.

## Risks / Trade-offs

- [`virtual-match` touche `round-scorecard`, `net-leaderboard` et `strokes-planner`] → conflits d'une ligne chacun (`truncate` devenu `truncate-x`, et les classes du cadre de la carte). Ses nouveaux noms coupés devront prendre `truncate-x`.
- [La page Parcours s'allonge de 18 px par parcours, soit 450 px pour 25] → accepté : une rating retirée par erreur coûte plus cher, « Retirer la rating » n'a pas de confirmation.
- [La pilule hors ligne recouvre 35 px de contenu au-dessus de la barre d'onglets ou de la barre d'enregistrement] → accepté : elle laisse passer les touchers, et la page défile dessous. Hors de l'éditeur, page défilée jusqu'en bas, elle couvre la ligne de version, et elle seule, tant qu'elle est affichée : le delta `app-shell` le permet (D5). Dans l'éditeur, elle couvre alors le bas du dernier bloc : le delta `offline-mode` le permet.
- [La ligne de version prend environ 33 px de plus dès 768 px de large] → accepté : c'est ce qui garde la fin du contenu lisible hors ligne.
- [La barre d'enregistrement prend 34 px de plus sans problème] → accepté : c'est le prix d'un bouton immobile, collé ou en bas de page.
- [Double toucher, appui long, correction du clavier, survol collé : Chrome sans interface ne les reproduit pas] → les tests prouvent les règles, un vrai iPhone prouve l'effet. À la charge du mainteneur, noté dans `ROADMAP.md`.
- [`scrollbar-gutter` invisible avec `make browser`, qui masque les barres] → le mesurer dans un Chrome lancé à part, sans `--hide-scrollbars`.

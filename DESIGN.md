# Design

L'interface suit « Golf handicap app redesign », le design commandé par le mainteneur : une maquette de téléphone de 390 × 844 px (`Golf App.dc.html`) qui dessine les neuf écrans, la barre d'onglets, le toast et la feuille. Interface en français, thème sombre seul. Les décisions sont dans l'ADR 0013 (refonte visuelle) ; l'ADR 0006 garde les primitives base-ui possédées, le garde-fou `theme-sources` et le toast par le flash d'Inertia.

## Direction

Une app de téléphone sombre et typographique : des chiffres en très grand, peu de traits, une barre d'onglets flottante et un bouton d'import toujours à portée de pouce.

- Fond presque noir, trois surfaces un cran plus claires, encre presque blanche. Aucune image : les chiffres en Geist Mono font la page.
- Chaque couleur vive porte un sens : ambre pour ce qui attend l'utilisateur (Importer, imports à vérifier, premier net, provisoire, case vide ou en erreur), rouge pour le sous le par et la suppression, cyan pour la lecture par l'IA, vert pour la rating confirmée. Les joueurs ont leur couleur, toujours accompagnée de leur nom.
- Listes en lignes séparées par des filets de 1 px sous un libellé de section, pas en cartes. Les tuiles et les feuilles sont arrondies, une seule ombre pour ce qui flotte.
- Une seule colonne de 390 px à toute largeur : le design ne dessine pas d'écran large.

## Tokens

`resources/css/tokens.css` est la source de vérité. Son bloc `@theme static` vide `--color-*`, `--text-*`, `--radius-*` et `--shadow-*`, puis déclare les tokens du design : une classe Tailwind par défaut comme `text-gray-500` ne produit aucun style. Aucun bloc `prefers-color-scheme` : `:root { color-scheme: dark }` dans `app.css`.

| Token                   | OKLCH                                                                                               | Hex             | Rôle                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------- |
| `bg`                    | `0.13 0.005 260`                                                                                    | `#060709`       | fond, `html`, `body`, bande de zone sûre, `theme-color`                                        |
| `surface-1`             | `0.17 0.006 260`                                                                                    | `#0E0F12`       | champs, listes, sous-totaux, feuille, tuiles                                                   |
| `surface-2`             | `0.2 0.006 260`                                                                                     | `#141619`       | barre d'onglets, survol de tuile, fond de photo                                                |
| `surface-3`             | `0.22 0.006 260`                                                                                    | `#191B1D`       | case de coups, pastille neutre, bouton d'enregistrement bloqué                                 |
| `rule`                  | `0.27 0.008 260`                                                                                    | `#24272A`       | filet sous un libellé de section, bordure à contour, contour de champ (exception de contraste) |
| `rule-soft`             | `0.21 0.006 260`                                                                                    | `#17181B`       | filet entre deux lignes                                                                        |
| `bar`                   | `0.3 0.008 260`                                                                                     | `#2B2E32`       | barre d'un différentiel qui ne compte pas                                                      |
| `ink`                   | `0.97 0.003 260`                                                                                    | `#F4F5F7`       | texte, bouton principal, onglet courant, toast, contour de focus                               |
| `ink-2`                 | `0.68 0.01 260`                                                                                     | `#95989F`       | texte secondaire, libellés, métas, indications de champ                                        |
| `ink-3`                 | `0.5 0.01 260`                                                                                      | `#606369`       | contrôle désactivé et décor, jamais de texte lisible                                           |
| `ink-4`                 | `0.4 0.01 260`                                                                                      | `#45484D`       | point d'un trou sans coup, bordure de case décochée (exception), segment « Double bogey + »    |
| `ink-soft`              | `0.88 0.005 260`                                                                                    | `#D5D7DB`       | lignes de règle et texte des cas particuliers de la page « Calcul de l'index »                 |
| `over`                  | `0.6 0.01 260`                                                                                      | `#7D8086`       | marques bogey et double bogey                                                                  |
| `accent`                | `0.78 0.16 60`                                                                                      | `#FF9C3B`       | Importer, à vérifier, « 1ER », provisoire, problèmes, case vide ou en erreur                   |
| `signal`                | `0.7 0.17 25`                                                                                       | `#F66D67`       | sous le par, « Supprimer », message d'erreur                                                   |
| `info`                  | `0.8 0.12 200`                                                                                      | `#43D5DC`       | lecture en cours, repère « Carte lue par l’IA »                                                |
| `ok`                    | `0.8 0.14 145`                                                                                      | `#81D584`       | rating confirmée, moyenne bonne                                                                |
| `on-signal`             | `#FFFFFF`                                                                                           | `#FFFFFF`       | texte du bouton rouge « Supprimer » (exception)                                                |
| `player-1` à `player-6` | `0.72 0.24 145`, `0.62 0.22 260`, `0.75 0.19 55`, `0.72 0.17 200`, `0.58 0.26 300`, `0.85 0.19 105` | hors gamut sRGB | couleurs de joueur                                                                             |

- Les fonds à 8, 15 et 22 % et les bordures à 50 et 60 % s'écrivent avec les modificateurs d'opacité (`bg-accent/15`), jamais en nouveau token.
- `--color-scrim` (`rgba(0, 0, 0, 0.6)`) est le voile de la feuille ; `--shadow-float` (`0 10px 30px rgba(0, 0, 0, 0.5)`) est la seule ombre, portée par la barre d'onglets, le bouton Importer, le toast, le calendrier de l'éditeur et la pilule « Hors ligne ».
- Rayons nommés par leur valeur : `rounded-pill` (999 px), `rounded-22` (coins du haut de la feuille), `rounded-14` (bouton collé en bas, groupe de tuiles), `rounded-12`, `rounded-10` (champ), `rounded-9`, `rounded-8` (sous-total, case de l'éditeur), `rounded-6` (case de coups), `rounded-4`, `rounded-3`, `rounded-2` (pastille de joueur).
- `app.css` pointe les variables shadcn des primitives sur ces tokens : `--background` → `bg`, `--foreground` et `--primary` → `ink`, `--primary-foreground` → `bg`, `--muted` → `surface-1`, `--muted-foreground` → `ink-2`, `--border` et `--input` → `rule`, `--destructive` → `signal`, `--destructive-foreground` → `on-signal`, `--ring` → `ink`.
- `:root` de `tokens.css` porte les durées (`--dur-*`), les marges (`--gutter` et `--gutter-nav`, 16 px chacune), la colonne (`--column` 390 px) et les z-index (`--z-*`) ; `:root` d'`app.css` les zones sûres (`--safe-top`, `--safe-bottom`).
- `cn` étend `tailwind-merge` avec les styles `--text-*`, les rayons et l'ombre de `tokens.css` : sans cela, `cn('text-bg', 'text-label')` retirait la couleur. `lib/utils.test.ts` échoue si un style manque.

## Échelle typographique

Chaque texte prend un style `text-*` de l'échelle, qui fixe taille, interlignage, approche et graisse ; la famille vient de `font-sans` (Geist) ou `font-mono` (Geist Mono). Aucun autre style de texte.

| Classe                                   | Famille   | Valeur                                  | Usage                                                                   |
| ---------------------------------------- | --------- | --------------------------------------- | ----------------------------------------------------------------------- |
| `text-display-xl`                        | Mono 500  | 88 / 1 / −0,06 em                       | index des pages Handicaps et « Calcul de l'index », « — » sans index    |
| `text-display-l`                         | Mono 500  | 48 / 0,9 / −0,04 em                     | coups reçus                                                             |
| `text-display`                           | Mono 500  | 44 / 1 / −0,04 em                       | index de l'accueil, net d'un round                                      |
| `text-kpi`                               | Mono 500  | 30 / 1 / −0,04 em                       | valeurs du bloc STATS                                                   |
| `text-title`                             | Geist 600 | 28 / 1,05 / −0,03 em                    | titre de page                                                           |
| `text-num-36`                            | Mono 500  | 36 / 1 / −0,04 em                       | différentiel de l'étape 02 du calcul de l'index                         |
| `text-num-l`                             | Mono 500  | 22 / 1                                  | jour d'un round, index de la page Joueurs, moyenne par par              |
| `text-name-l`, `text-name-l-course`      | Geist 600 | 22 / 1 / −0,01 em ; 22 / 1,1 / −0,02 em | nom du classement d'un round ; parcours du dernier round                |
| `text-name-m`, `text-name-m-17`          | Geist 600 | 20 / 1 / −0,01 em ; 17 / 1              | nom de la page Joueurs ; nom de l'accueil, parcours de la page Parcours |
| `text-num-m`, `-18`, `-17`, `-16`, `-15` | Mono 500  | 24, 18, 17, 16, 15 / 1                  | net du dernier round, rang, numéro de trou, case, brut                  |
| `text-num-20`                            | Mono 500  | 20 / 1 / −0,03 em                       | différentiels de la liste et cases d'ajustement du calcul de l'index    |
| `text-body-l`                            | Geist 500 | 16 / 1                                  | champs et listes déroulantes                                            |
| `text-label`, `-14`, `-13`               | Geist 600 | 15, 14, 13 / 1                          | boutons et noms de ligne ; onglets de joueur ; libellé d'onglet         |
| `text-prose`                             | Geist 400 | 15 / 1,45                               | lignes de règle du calcul de l'index                                    |
| `text-body`, `-13`, `-12`                | Geist 400 | 14, 13, 12 / 1,5                        | messages vides ; texte courant ; explications                           |
| `text-link`, `-13`                       | Geist 500 | 14, 13 / 1                              | liens de rangée ; liens d'action                                        |
| `text-meta`, `-12`, `text-meta-round`    | Mono 500  | 13, 12 / 1 ; 12 / 1,4                   | index d'un joueur, métas ; méta d'un round                              |
| `text-section`                           | Mono 500  | 11 / 1 / 0,08 em, capitales             | libellés de section                                                     |
| `text-caption`, `-9`                     | Mono 500  | 10 / 1 / 0,08 em, capitales ; 9 / 1     | libellés de colonne ; numéro de trou des coups, date des barres         |

Les capitales passent par `uppercase` : le DOM garde la casse d'origine, et les tests cherchent ce texte. Quand le design change le mot lui-même (« 1ER NET », « À VÉRIFIER », « ENREGISTRÉ »), le DOM porte le nouveau mot.

## Polices

- Geist (400, 500, 600) pour le texte, les titres, les noms et les boutons ; Geist Mono (500, 600) pour les chiffres, les libellés de section et de colonne, les métas. Tout nombre affiché en colonne est en Geist Mono, pour que « 1 » et « 8 » aient la même largeur.
- Servies par les deux `local()` de `vite.config.ts` depuis les paquets `@fontsource` verrouillés, variables `--font-geist` et `--font-geist-mono`. Un seul fichier par graisse : le WOFF2 du sous-ensemble `latin`, qui couvre le français (é, è, à, ç, œ). Aucun WOFF, aucun `latin-ext` : un caractère hors du sous-ensemble s'affiche dans la police de repli, sans téléchargement. La page précharge ces cinq fichiers et rien d'autre ; `tests/Feature/FontLoadingTest.php` le vérifie sur le build.
- Avant l'arrivée de Geist, le texte s'affiche en « Geist fallback » et « Geist Mono fallback » : Arial aux métriques ajustées (`size-adjust`, `ascent-override`, `descent-override`), écrites dans `resources/css/app.css` pour que la page ne saute pas au changement de police.
- Aucune page ne charge de ressource d'un autre domaine, Google Fonts compris ; `tests/Feature/PageAssetsTest.php` le vérifie.
- Sentient, présente dans l'archive du design, n'est pas livrée : le design final ne s'en sert pas, et sa licence interdit de la publier dans un dépôt public.

## Cadre et mesures

- Colonne : `main`, la barre d'onglets et le bouton Importer tiennent dans `max-w-(--column)` (390 px) centrée ; en dessous, la page occupe l'écran. Le fond de `body` reste `bg` à toute largeur.
- Marges latérales de 16 px (`px-(--gutter)`) sur toutes les pages, connexion comprise, alignées sur la barre flottante (`--gutter` = `--gutter-nav`). Les deux jetons restent distincts pour que la barre puisse évoluer seule.
- Bande de zone sûre : un élément fixe (`data-slot="safe-area-band"`) de `--safe-top` de haut, fond `bg`, au-dessus du contenu. Pas d'en-tête collé.
- Rangée du haut (`PageTopRow`), 44 px, qui défile avec la page : « Golf » à gauche (lien vers l'accueil, sauf sur l'accueil) ou un lien de retour (chevron de 18 px, `text-link` gris), les actions à droite. Haut à `max(44px, safe-top)` pour une rangée à retour ou à actions, `max(54px, safe-top)` pour « Golf » seul ou suivi d'une valeur : sans zone sûre, la mesure du design ; avec une zone sûre plus haute, la rangée commence à son bas, sans marge ajoutée.
- Bas de page : `pb-[calc(108px+var(--safe-bottom))]`, pour que la ligne de version, 44 px de haut à toute largeur, reste au-dessus de la barre flottante. Hors ligne, page défilée jusqu'en bas, la pilule « Hors ligne » peut couvrir cette ligne, et rien d'autre.
- Barre de défilement : sa place est réservée (`scrollbar-gutter: stable` sur `html`), la colonne ne bouge donc pas d'une page à l'autre ni à l'ouverture d'une feuille. Sans effet sur téléphone, où la barre flotte.
- Barre d'onglets (`AppNav`, `NavLink`) : `nav` fixe à 28 px au-dessus du bas de la zone sûre, pilule de 60 px de haut, fond `surface-2`, filet `rule`, quatre onglets (Rounds, Handicaps, Parcours, Joueurs) dont seul le courant montre son libellé, puis le bouton rond Importer de 60 px, ambre, avec la pastille du nombre d'imports à vérifier. Le libellé est toujours dans le DOM et le lien garde son `aria-label`. `aria-current="page"` sur la section courante, sur Importer pour `/import`.
- Écrans de l'éditeur (nouveau round, modification, vérification d'un import) : la page déclare `layout = { chrome: 'editor' }`, le layout ne rend ni barre d'onglets ni Importer ; le lien de retour et `EditorSaveBar` en tiennent lieu.
- Zone de toucher : un lien ou un bouton dessiné sous 44 px de haut porte `touch-target`, qui répond sur 44 px dans les deux sens sans changer le dessin (croix d'un alias, « Modifier » d'un joueur, liens de rating et d'un parcours, « Voir le round existant », flèches du calendrier). Deux zones ne se recouvrent pas : les rangées de ces éléments gardent assez d'écart pour 44 px entre les centres, soit 12 px entre deux rangées d'alias et avant « Modifier », 4 px entre deux rangées de liens d'un parcours. Les deux positions du sélecteur de mode, dessinées sur 42 px, débordent de 1 px. Exceptions : un lien écrit dans une phrase, et les jours du calendrier sous 348 px de large.
- Gestes : un double toucher sur un contrôle ne zoome pas (`touch-action: manipulation`), le zoom à deux doigts reste. Un appui long ne sélectionne le texte que du contenu, jamais celui d'un bouton, d'une case ou d'un onglet de la barre. `hover:` ne vaut que pour une souris ou un pavé tactile. Les champs de nom (joueur, alias, parcours, tees) portent `NAME_FIELD` : ni correction ni soulignement du clavier.
- Cibles tactiles de 44 px au moins ; champs et listes déroulantes de 48 px à texte de 16 px (iOS ne zoome pas au focus) ; boutons de liste 44 px ; bouton principal collé en bas 56 px ; boutons de la feuille 52 px.

## Composants

Primitives sous `resources/js/components/ui/`, possédées par le projet (ADR 0006), restylées sans changer leur API :

- `button` : `default` plein encre, `outline` à contour `rule`, `ghost`, `destructive` plein rouge à texte `on-signal` ; hauteurs 44, 48, 52 et 56 px.
- `input`, `native-select` : 48 px, `surface-1`, contour `rule`, rayon 10 px. En erreur (`aria-invalid`), contour `accent/60` sur fond `accent/8`, et le libellé d'un `Field` invalide passe en `accent` ; le message sous le champ reste `signal`.
- `badge` : pastilles d'état en Geist Mono 10 ou 12 px, capitales, rayon 999 px, texte de la couleur de l'état sur cette couleur à 15 % ; état neutre en `ink-2` sur `surface-3`.
- `alert-dialog` : une feuille du bas, bâtie sur le `Dialog` de base-ui avec `role="alertdialog"` pour que toucher le voile la ferme. Fond `surface-1`, filet du haut `rule`, coins du haut de 22 px, titre en Geist 600 20 px, bouton d'action puis « Annuler », de 52 px. L'attente s'affiche entre le texte et les boutons, dans la place réservée de `FormStatus`.
- `toaster` : sonner en pilule centrée à 52 px sous la zone sûre, 2,2 s. Confirmation claire avec coche dans un `role="status"` ; erreur en pilule rouge sans coche dans un `role="alert"`. Toucher la pilule la ferme. sonner place et empile les messages ; la pilule (`ToastPill`) tient son mouvement et son temps, parce que sonner retire un message 200 ms après l'avoir fermé.
- `pending` : région `role="status"` toujours montée ; pendant l'attente, l'orbe de `thinking-orbs` en variante sombre et un texte en `text-meta-12` `ink-2` qui finit par « … ».
- `checkbox`, `calendar`, `popover`, `field`, `label`, `alert`, `table`, `separator` aux surfaces et à l'échelle du design.

Composants du cadre et du thème sous `resources/js/components/` :

- `PageTopRow`, `SectionLabel` (libellé de section en `text-section` `ink-2`, 10 px au-dessus d'un filet `rule`, valeur à droite dans le même style), `AppNav`, `NavLink`, `AppVersion`, `LogoutButton`, `OfflineStatus` et `OfflinePill` (voir « Hors ligne »).
- `FormStatus` : la place réservée à l'attente et au refus d'un envoi, 24 px au moins, présente et vide au repos. Rien ne bouge donc quand `pending` ou le refus (`text-body-12` `signal`, `role="alert"`) arrive, et l'attente remplace l'ancien refus. Elle prend la place d'une marge existante. Un refus de plusieurs lignes l'agrandit. Toute attente écrite l'emploie, sauf la barre d'enregistrement et la sauvegarde automatique de l'éditeur, qui ont leur propre rangée.
- `PlayerSwatch` : pastille de 6, 8 ou 10 px, rayon 2 ou 3 px, cachée aux lecteurs d'écran. Le rang `colorSlot` (0 à 5) vient du serveur (`Player::withColorSlot()`, rang de création modulo 6, rien en base) ; `PLAYER_BG` et `PLAYER_TEXT` l'associent à `player-1` … `player-6`.
- `scores/score-mark` : double cercle pour un eagle ou mieux, cercle pour un birdie (chiffre et trait en `signal`), carré pour un bogey, double carré pour un double bogey ou plus (trait `over`, chiffre en encre), rien au par. Annonces « 3, eagle », « 3, birdie », « 5, bogey », « 7, double bogey ou plus », « 4 ».
- `BrandMark` : le dessin du drapeau, repris par `favicon.svg` et les icônes ; plus affiché dans l'interface, où « Golf » s'écrit en texte.

Composants des pages :

- Rounds : `rounds/net-leaderboard` (classement net, « 1ER » en pastille ambre), `rounds/round-scorecard` (une rangée par trou, scores marqués par `ScoreMark`), `rounds/delete-round` (feuille de suppression). L'en-tête de la carte donne les cinq premières lettres de chaque nom ; des joueurs qui les partagent se lisent « JEA…F » et « JEA…P », et leur colonne est annoncée par le nom complet.
- Éditeur (`round-editor/*`) : `round-editor` tient l'état et compte les problèmes ; `score-grid` (une rangée par trou, cases de 44 px en Geist Mono 16 px, OUT, IN et TOT calculés, case en erreur en ambre) ; `line-players` ; `date-field` ; `distances-block` (bloc « Distances » replié, `details` natif) ; `editor-save-bar` (bouton « Enregistrer » collé en bas, bloqué en `surface-3` / `ink-3` tant qu'il reste des problèmes ; au-dessus, une rangée de 24 px au moins, toujours présente, porte l'attente ou les problèmes, jamais les deux) ; `autosave` sur l'écran d'un import, dont l'état a sa propre ligne de 20 px sous le repère IA.
- Handicaps : `player-tabs` (onglets de joueur), `differential-bars` (barres CSS, la barre qui compte dans la couleur du joueur, celle qui ne compte pas en `bar`), `scoring-stats` (bloc STATS), `round-history`, `ComputationLink` (`computation-help.tsx`, lien « Comment l’index est calculé » vers `/handicaps/calcul` en `text-link-13` gris, souligné au survol, 44 px de haut, avec `?joueur=` depuis la page Handicaps ; le fichier exporte aussi `RULE_LINES`, les sept lignes de règle, seule source de leur texte).
- Calcul de l'index (`handicaps/computation/*`) : `step-heading` (libellé d'étape en `text-section`, numéro à la couleur du joueur, libellé en `ink-2`, filet `rule`) ; `adjusted-score-step` (dernier trou plafonné, coups barrés, « MAX » et par + 4, puis « DERNIER ROUND » en `text-kpi`) ; `differential-step` (formule en `text-num-m-17`, différentiel en `text-num-36` à la couleur du joueur) ; `retained-step` (escalier de 20 marches, la marche du joueur à sa couleur, puis la liste des 20 derniers rounds, différentiels en `text-num-20`) ; `adjustment-step` (quatre cases, différences en `text-num-20`, celle du joueur bordée à sa couleur) ; `index-step` (moyenne et ajustement en `text-num-m-17`, index en `text-display-xl`) ; `special-cases` (pastilles « PROVISOIRE » et « SANS RATING », lignes en `ink-soft`). Les lignes de règle sont en `text-prose` `ink-soft`.
- Coups, sous-page de Handicaps hors de la barre (lien « Coups à donner » à droite du titre de Handicaps, retour « Handicaps ») : `strokes/strokes-planner`, `segmented-control` (« Écart » / « Complet »), `stroke-hole-grid` (cases de coups, point `ink-4` d'un trou sans coup, caché aux lecteurs d'écran).
- Import : `import-tile`, `import-upload`, `import-list`, `delete-import`, `decode-photo`, `unreadable-photo`.
- Parcours : `courses/lookup-status`, `sgt-outcome`, `course-action`, `manual-rating-form`.
- `players/inline-form` : un champ et un bouton, l'attente et le refus du serveur sous le champ dans `FormStatus`, le refus relié par `aria-describedby`.

Écarts assumés à l'écran « Calcul de l'index » de l'archive :

- Rounds non retenus de la liste : l'archive les passe à l'opacité 0,42, ce qui met le texte sous 4,5:1. Ils prennent `ink-2`, sans pastille ; un round retenu garde `ink` et la pastille de 8 px du joueur, au nom accessible « Retenu ».
- Pastille « SANS RATING » : la variante neutre de `badge` (`ink-2` sur `surface-3`), au lieu du fond `rule` de l'archive.
- Case d'ajustement appliquée : `aria-current="true"` et un texte masqué « appliqué », en plus de la bordure à la couleur du joueur.
- Mois abrégés (« OCT », « AOÛT », « SEPT ») écrits tels quels dans le DOM, comme les mots que le design change ; le nom du parcours passe par `uppercase`.
- Texte des cas particuliers en `text-body` (14 / 1,5) au lieu de 14 / 1,45 ; onglets de joueur non choisis en gris, comme sur la page Handicaps, alors que l'archive les dessine en encre.

## Hors ligne

Écrans et messages du mode hors ligne (ADR 0016). Tokens existants seulement, aucun nouveau token.

- Section « EN ATTENTE D'ENVOI » de l'écran Importer : au-dessus de « IMPORTS », présente tant qu'au moins une photo attend sur l'appareil, absente sinon. Libellé de section (`SectionLabel`) avec le nombre de photos à droite. Une ligne par photo, la plus ancienne en premier : miniature, heure de la prise dans le fuseau d'affichage (« 21:04 ») et l'action « Retirer », de 44 px de haut au moins. Pendant l'envoi, l'indicateur `pending` de la section dit « Envoi de 2 photos… » (« Envoi d'1 photo… » pour une seule) et « Retirer » est désactivé sur la photo en cours. Elle tient dans la colonne à 320 px sans défilement de côté.
- Messages de l'écran Importer : sans réseau, « Photo gardée sur le téléphone. Elle partira au retour du réseau. » remplace « Envoi de la photo… », et les tuiles redeviennent actives. Après un envoi de la file, le toast « 2 photos envoyées. » (« 1 photo envoyée. »). Une photo refusée par le serveur montre le refus avec le lien « Saisie manuelle », comme une photo illisible. Une photo que le téléphone n'a pas pu garder (stockage indisponible ou plein) donne le toast d'erreur « Photo non gardée sur le téléphone. Réessaie. » et rien ne part. Un envoi arrêté par une session expirée ouvre l'écran du code sans « Photo gardée… ».
- Bandeau « Hors ligne » (`offline-banner.tsx`) : une pilule flottante au-dessus de la barre du bas, sur chaque page, tant que l'appareil est hors ligne ou que la page affichée vient d'une copie gardée. Pour une copie, « Hors ligne · page du 30 oct. à 21:04 », heure de la copie dans le fuseau d'affichage (`formatStoredAt`). Le dessin (`OfflinePill`) est centré dans la colonne, fond `surface-1`, filet `rule`, `shadow-float`, texte en `text-meta-round` `ink-2` ; il ne déplace rien, laisse passer les touchers et reste caché aux lecteurs d'écran. Il finit à 100 px du bas de la zone sûre, 12 px au-dessus de la barre d'onglets ; dans l'éditeur, il est posé sur le bord haut de la barre d'enregistrement. L'annonce (`OfflineStatus`) est une région `role="status"` invisible, toujours montée, annoncée une fois. Le bandeau disparaît au retour du réseau sans recharger la page, et à la première réponse réseau d'une visite.
- Toasts du hors ligne, en pilule d'erreur du `toaster` : « Page indisponible hors ligne. » quand une page sans copie est demandée (la page courante reste affichée), « Hors ligne : rien n'a été envoyé. » quand une écriture échoue faute de réseau (le formulaire garde la saisie).
- Écran « Hors ligne » (`public/offline.html`) : affiché à une ouverture à froid sans réseau sur une adresse sans copie. Fichier autonome, hors de `resources/js` et donc hors de `theme-sources.test.ts` : HTML et CSS en ligne, sans police distante ni donnée, couleurs recopiées des tokens (fond `bg` `#060709`, texte `ink` `#F4F5F7`, texte secondaire `ink-2`, bouton `accent` à texte `bg`), police système. « Golf » en libellé capitales, titre « Hors ligne », « Cette page n'a pas encore été ouverte sur ce téléphone. », puis le bouton « Importer une carte » vers `/import`, de 48 px. `tests/Feature/OfflinePageTest.php` en compare les textes et le fond aux littéraux de la spec ; un token de fond ou d'encre modifié se reporte dans ce fichier.

## Mouvement

Les animations du design sont toutes reprises. Courbes `--ease-design` (`cubic-bezier(0.2, 0.8, 0.2, 1)`) et `--ease-pop` (`cubic-bezier(0.3, 1.6, 0.5, 1)`) ; durées `--dur-press` 150 ms, `--dur-fade` 250 ms, `--dur-swap` 300 ms, `--dur-nav` 350 ms, `--dur-sheet` 400 ms, `--dur-enter` 420 ms, `--dur-bar` 600 ms.

- Entrée de page : `main` passe d'une opacité 0 à 1 (320 ms `ease`) et de 10 px plus bas à sa place (420 ms, courbe), à chaque changement de chemin, pas à chaque requête (`useEntered` et `pageEnterStyle` de `lib/motion.ts`, deux `requestAnimationFrame`). Toucher l'onglet de la section courante remonte la page par un défilement doux sans rejouer l'entrée.
- Appui : ligne de liste à l'opacité 0,6 ; onglet à l'échelle 0,94, onglet de joueur 0,96, Importer 0,92, tuile 0,97, « Enregistrer » 0,98. Tous en 150 ms (`--dur-press`), même quand les couleurs du même élément changent plus lentement : une transition par propriété (`[transition:…]`), pas une durée commune.
- Onglets : fond, couleur et remplissage en 350 ms ; le libellé s'ouvre de 0 à 90 px de largeur maximale et de 0 à 8 px de marge en 350 ms, son opacité en 250 ms.
- Handicaps : l'index s'échange en deux temps (`useSwap`, 140 ms) ; les barres partent de 4 px et grandissent en 600 ms, leur couleur change en 300 ms (`ease`), les segments de répartition partent de 0 en 700 ms, de nouveau à chaque joueur.
- Case à cocher, sélecteur de mode, tuile au survol (fond en 200 ms), bouton « Enregistrer » (fond et texte en 300 ms `ease`), toast (descente de 16 px et échelle 0,96 à 1 en 400 ms, courbe, opacité en 250 ms `ease`, puis la même sortie après 2,2 s ; le temps s'arrête sous le pointeur, au focus et en arrière-plan), feuille (voile en 300 ms, translation du bas en 400 ms ; les deux se ferment en 250 ms).
- Calendrier de l'éditeur : de l'échelle 0,95 et de l'opacité 0 à sa place, depuis le champ « Date », en 250 ms (courbe) ; il se ferme de même en 150 ms. Ce qui s'ouvre et se ferme est une transition entre `data-starting-style` et `data-ending-style`, jamais une image clé : fermé pendant l'ouverture, il repart de son état du moment.
- Ajouts au design : à l'appui, un bouton actif passe à l'échelle 0,98 en 150 ms (`ease-out`), ou à 0,92 à icône seule, flèches du calendrier comprises ; ses jours prennent 0,98, un bouton désactivé ne bouge pas. Ce qui n'a pas de fond répond comme une ligne de liste, à l'opacité 0,6 en 150 ms (`ease`) : la rangée des imports à vérifier de l'accueil, et par l'utilitaire `press-dim` d'`app.css` tout lien texte, tout bouton dessiné comme un lien, la croix d'un alias, « Distances » et la ligne d'un joueur de la page Coups. Désactivé, rien ne change ; une ligne de Coups ne porte donc `press-dim` que si sa case est active. `press-dim` ne va jamais avec une classe `transition-[…]`, qui lui retire `opacity` : une position du sélecteur de mode écrit à la place une transition par propriété, couleur en 300 ms et opacité en 150. Une pastille d'état qui change d'état sur place passe de l'ancien fond et de l'ancienne couleur de texte aux nouveaux en 300 ms (`ease`) ; son texte change aussitôt. Le contenu révélé, ajouté à une page déjà ouverte (utilitaire `reveal` d'`app.css`), passe de l'opacité 0 à 1 et descend de 6 px à sa place en 250 ms (`--ease-design`), utilisable dès la première image. Sa hauteur ne s'anime jamais, il n'a qu'une entrée et disparaît d'un coup. Un contenu présent à l'ouverture de la page arrive avec elle, sans entrée propre (`useChangedSinceMount` de `lib/motion.ts`). Sous mouvement réduit, `reveal` ne joue rien.
- Chaque transition nomme ses propriétés ; jamais `transition-all`, jamais `outline`. Hauteur, largeur, largeur maximale, marge et remplissage ne s'animent que là où le design les anime.
- Mouvement réduit : `base.css` ramène animations et transitions à 0,01 ms sous `prefers-reduced-motion: reduce`, et `lib/motion.ts` donne l'état final dès la première image, sans transition en ligne. Feuille, voile et calendrier annulent aussi leur état de départ (`motion-reduce:data-starting-style:…`), que base-ui garde une ou deux images.

## Contraste

- Texte courant et secondaire : au moins 4,5:1 sur chacun de leurs fonds (page, surfaces 1 à 3, pastilles). Marques non textuelles (focus, marque au-dessus du par) : au moins 3:1 contre le fond.
- Trois exceptions exactement, décision du mainteneur (ADR 0013) : contour de champ `rule` à 1,34:1, bordure de case décochée `ink-4` à 2,18:1, texte blanc sur le bouton rouge à 2,88:1. Aucune autre.
- Hors des paires : `ink-3` seulement pour un contrôle désactivé ou du décor ; `ink-4`, `bar` et `rule-soft` pour du décor masqué aux lecteurs d'écran, un trait sans information, ou une marque dont l'information est aussi écrite (segment « Double bogey + », barre d'un différentiel qui ne compte pas). Une indication de champ prend `ink-2`.
- Focus : contour `ink` de 2 px décalé de 2 px sur `:focus-visible`, dans la même image, sans transition. Le design ne dessine pas de focus ; ce contour est le seul ajout.

## Règles d'écran

- Composer à 390 px, vérifier à 320 px. Dès 320 px, rien ne défile de côté, ni la page ni un cadre, feuille et calendrier ouverts compris ; un nom de joueur trop long se coupe par « … » et reste lisible ailleurs ou dans son nom accessible. Un alias, un parcours et un lieu passent à la ligne au lieu de se couper, à l'intérieur d'un mot s'il le faut (`[overflow-wrap:anywhere]`). Un nombre ne se coupe jamais : « 77,1 / 155 » et « 104 − 33 » tiennent sur une ligne. À 320 px, les colonnes de joueur d'une carte passent de 52 à 44 px.
- Tout nom coupé porte `truncate-x`, jamais `truncate`, qui rogne aussi les accents et les cédilles en hauteur ; dans une rangée flex, il porte aussi `min-w-0`. En haut d'un cadre qui défile, laisser 4 px au-dessus d'un tel nom, repris par la marge (`-mt-1 pt-1`).
- Au-delà de 390 px, la même colonne centrée ; aucune navigation en haut.
- Thème sombre quel que soit le réglage de l'appareil, sans réglage ni cookie `appearance`. `app.blade.php` déclare `color-scheme: dark`, une seule `theme-color` `#060709` et la barre d'état `black` de l'application installée.
- La zone sous la barre d'état reste opaque, couleur `bg`, en haut de page comme après défilement.
- Apostrophes typographiques dans les textes de l'interface.

## Garde-fous

- `resources/js/tests/theme-sources.test.ts` parcourt les `.ts` et `.tsx` de `resources/js`, primitives comprises, hors code de Wayfinder et hors tests. Il échoue en nommant le fichier qui écrit une couleur en dur (`#rrggbb` entre guillemets, `[#`, `oklch(`, `rgb(`, `hsl(`) ou une transition globale. Seule exception : la barre de progression d'Inertia dans `app.tsx`, en `#F4F5F7`, qui ne lit pas les variables CSS.
- `theme-tokens.test.ts` compare chaque token de `tokens.css` aux littéraux du design.
- `theme-contrast.test.ts` convertit les OKLCH en sRGB, compare aux hex du tableau ci-dessus, vérifie chaque paire et la liste littérale des trois exceptions avec leurs ratios ; un token de couleur hors des paires, des exceptions et de la liste « hors paires » le fait échouer, comme un texte lisible en `text-ink-3` ou `text-ink-4`.
- `tabular-figures.test.ts`, `reduced-motion.test.ts`, `reveal.test.ts`, `motion.test.tsx` gardent les chiffres en Geist Mono et le mouvement réduit.

## Icônes et manifest

- `vendor/bin/sail artisan app:icons` dessine avec GD le drapeau sur fond `#060709`, green `#191B1D`, mât `#F4F5F7`, fanion `#F66D67`, et écrit `public/icons/icon-192.png`, `public/icons/icon-512.png` et `public/apple-touch-icon.png` (180 px). Les PNG sont versionnés ; relancer la commande quand la palette change, avec les constantes de `GenerateAppIcons`.
- `public/favicon.svg` reprend le même dessin aux mêmes couleurs.
- `public/manifest.webmanifest` : « Handicaps golf », nom court « Golf », `standalone`, `theme_color` et `background_color` `#060709`.
- Un token de fond ou d'encre modifié se reporte dans ces fichiers et dans `app.blade.php`. `tests/Feature/AppIconsTest.php`, `WebManifestTest.php` et `DocumentHeadTest.php` comparent aux littéraux de la spec.

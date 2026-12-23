# Design : tenir face aux pires données réelles

## Context

Voir `proposal.md` pour le besoin. Les casses viennent d'un passage du skill `break-ui` fait pendant la proposition, dans Chrome à 390 et 320 px, sur les assets compilés de cette branche. Les props de chaque page ont été remplacées dans la réponse du serveur, sans rien écrire en base.

Limites du serveur : nom de joueur et alias 50 caractères, parcours et tees 100, parcours SGT et lieu 200.

| Page | Valeur | Ce qui a été vu | Cause |
| --- | --- | --- | --- |
| Rounds | gagnant de 34 lettres, trois ex æquo | le gagnant recouvre le parcours, puis sort de l'écran | `pages/rounds/index.tsx` : troisième colonne `auto`, gagnants en `whitespace-nowrap` |
| Coups | nom de 48 lettres | tous les « Index … » finissent à 496 px, hors de l'écran | `strokes-planner.tsx` : un `<fieldset>` a `min-width: min-content` par défaut, donc `truncate` ne coupe rien |
| Joueurs | alias de 47 lettres | texte jusqu'à 364 px sur un écran de 320, croix hors de l'écran | `pages/players/index.tsx` : pastille `h-8` sans largeur maximale |
| Éditeur | parcours de 101 lettres | `PUT` refusé (303), aucun message, page identique | `round-editor.tsx` : ni `maxLength`, ni affichage du refus |
| Carte d'un round | Jean-François et Jean-Philippe | deux colonnes « JEAN- » | `round-scorecard.tsx` : `slice(0, 5)` |
| Accueil, Joueurs | aucun joueur | un titre et un filet, rien dessous | aucun état vide |
| Round, accueil | handicap de jeu −2 | « 72 − -2 » | nombre écrit brut dans `net-leaderboard.tsx` et `home.tsx` |
| Accueil | « Jo » sans index, à 320 px | « J… » ; « 104 » et « − 33 » sur deux lignes | nom et brut rétrécissent ensemble |
| Parcours | lieu sans espace, tee long | lieu jusqu'à 384 px sur 320 ; « 77,1 / » et « 155 » séparés | `sgt-outcome.tsx` |
| Feuille de suppression | parcours sans espace | texte de 376 px dans 320 | `ui/alert-dialog.tsx`, description |
| Calcul de l'index | parcours sur 3 ou 4 lignes | texte collé aux filets | `retained-step.tsx` : `min-h-14` sans marge |

Ont tenu : onglets de joueur, historique et graphique des Handicaps, titre et méta d'un round, classement net aux noms longs, cartes à 12 coups par trou, imports dans leurs cinq états, page Rounds à 1 000 rounds, pages vides de Rounds, Handicaps, Parcours et Importer. Aucune page n'a défilé de côté : `base.css` coupe ce qui dépasse, donc la largeur de la page ne révèle pas ces casses.

## Goals / Non-Goals

**Goals :**

- Corriger chaque casse là où elle naît, avec les classes et les tokens existants.
- Laisser l'écran inchangé avec « Gab », « Manu » et « BETHPAGE BLACK ».

**Non-Goals :**

- Un composant commun « nom coupé » : les quelques endroits n'ont ni la même taille ni le même voisin.
- Une bascule ou un jeu de données d'essai dans l'application.

## Decisions

### D1. `scorecardNames` calcule les en-têtes de la carte ensemble

`resources/js/lib/scorecard-names.ts` exporte `scorecardNames(names: string[]): string[]`, un libellé par nom, dans le même ordre :

1. mettre chaque nom en capitales (`toLocaleUpperCase('fr')`) et le découper en caractères par `[...nom]`, pour ne pas casser un emoji ;
2. grouper les noms dont les cinq premiers caractères sont identiques ; un nom seul dans son groupe garde ces cinq caractères ;
3. dans un groupe, réduire chaque nom à ses lettres et chiffres (`/[\p{L}\p{N}]/u`), et chercher la première position où son caractère diffère de celui de chacun des autres à la même position, un nom fini comptant comme différent ;
4. position trouvée : trois premiers caractères du nom, « … », ce caractère. Sinon : les cinq premiers caractères.

Une fonction et non un calcul par colonne, parce que le libellé d'un joueur dépend des autres. `RoundScorecard` l'appelle avec `card.lines`. Une colonne dont le libellé contient « … » reçoit `aria-label={line.name}` ; les autres gardent leur texte.

La réponse du mainteneur ne parle que de deux joueurs. À trois, « la première lettre qui diffère » est lue comme celle qui diffère de tous les autres : c'est la seule lecture qui sépare Jean-Philippe de Jean-Paul.

Mesuré : « JEA…F » tient dans 44 px, sans être coupé par `truncate`.

Écarté : comparer les noms en gardant traits d'union et espaces, qui donnerait « MAR…- » pour Marie-Ève.

### D2. Page Rounds : troisième colonne bornée

La grille devient `grid-cols-[44px_minmax(0,1fr)_fit-content(100px)]`. `fit-content` laisse la colonne à la largeur de « Manu » et ne la borne qu'au-delà ; 100 px laissent « Jean-Philippe, » entier (97 px environ) et 116 px au parcours sur un écran de 320.

- La colonne reçoit `min-w-0`, sinon son contenu en `nowrap` impose sa largeur.
- Le conteneur des gagnants (`round-winner`) prend `max-w-full text-right` et perd `whitespace-nowrap`. Sans `max-w-full`, cet enfant d'une colonne `items-end` garde la largeur de son contenu, et le `max-w-full` de chaque gagnant se calcule sur elle : rien ne se coupe. `text-right` aligne à droite les ex æquo passés à la ligne. Le conteneur du « — » ne change pas.
- Chaque gagnant est un `inline-block max-w-full truncate align-bottom`, sa virgule comprise, séparé du suivant par une vraie espace. Le texte lu reste « Gab, Manu ».
- Le nom d'un joueur prend `min-w-0 truncate`, son brut `flex-none`, dans une ligne `min-w-0 max-w-full`. Une vraie espace reste entre les deux dans le DOM, pour le texte « Gab 72 » et le nom accessible du lien ; l'écart visible reste d'une espace.
- Le parcours prend `[overflow-wrap:anywhere]`, comme sur l'accueil et la page Parcours.

Mesuré dans Chromium à 320 px, sur une reproduction : sans `max-w-full` sur le conteneur, le gagnant recouvre le parcours (74 à 190 px) ; avec lui, il va de 204 à 304 px, coupé par « … », et les trois ex æquo tiennent sur trois lignes. « Gab, Manu » reste sur une ligne.

Le nom complet d'un gagnant coupé reste dans le DOM et sur la page du round.

Écarté : passer le gagnant sous le parcours, qui change la grille du design pour tous les rounds.

### D3. Page Coups

`min-w-0` sur le `<fieldset>`. Rien d'autre : les noms ont déjà `truncate`, les index `flex-none`.

### D4. Le brut et le handicap de jeu

`net-leaderboard.tsx` exporte `grossLabel(entry)`, qui rend « 104 − 33 », « 70 − −2 » (U+2212) ou « 131 · pas encore d'index », et `home.tsx` s'en sert. Le format « {brut} − {handicap de jeu} » vient de la spec, le vrai signe moins de DO44, déjà appliqué par `formatTenths` et la page Coups.

Écarté : « 70 + 2 », plus naturel mais un autre format que celui de la spec.

Sur l'accueil, le brut d'un joueur classé prend `flex-none whitespace-nowrap`. Celui d'un joueur sans index prend `shrink-999` : il passe à la ligne avant que le nom rétrécisse. Essayé à 320 px : « Jo » entier, « 104 − 33 » sur une ligne.

### D5. États vides

Le texte « Aucun joueur. » reprend les classes de la page Handicaps (`mt-5 text-body text-ink-2`). Sur l'accueil, il remplace le `<ul>` sous « INDEX », suivi du lien vers `PlayerController.index` (Wayfinder) avec `ACTION_LINK` et `text-link`. Sur la page Joueurs, il remplace le `<ul>` et en garde le filet du haut, comme la page Parcours vide.

### D6. Alias : passer à la ligne plutôt que couper

La pastille passe de `h-8` à `min-h-8 max-w-full py-1`, son texte à `min-w-0 [overflow-wrap:anywhere]`, son bouton à `flex-none`. La règle générale coupe un nom trop long par « … » s'il se lit ailleurs ; un alias ne se lit que là, et c'est lui qu'on décide de retirer.

### D7. `maxLength` dans l'éditeur

`maxLength={100}` sur les deux champs de `TEXT_FIELDS`. Le serveur garde sa règle.

Écarté : un contrôle de cohérence de plus, à écrire en TypeScript, en PHP et dans `round-checks.json`, pour une valeur que le champ peut empêcher.

### D8. Parcours, feuille, calcul

- `sgt-outcome.tsx` : `[overflow-wrap:anywhere]` sur le lieu d'un candidat, le nom d'un tee et la proposition ; `min-w-0` sur les blocs qui les portent ; `whitespace-nowrap` sur chaque « rating / slope », et `flex-none` dans la ligne d'un tee. Dans la proposition, « rating / slope » prend pour cela son propre `<span>` ; le texte lu reste « Proposition : tee Red, 71,4 / 144 ». `getByText` ne lit que les nœuds de texte directs d'un élément : le seul test existant qui cherche cette phrase ainsi passe à `getByTestId('course-proposal')` (tâche 4.5).
- `ui/alert-dialog.tsx` : `[overflow-wrap:anywhere]` sur la description, donc pour toute feuille.
- `retained-step.tsx` : `py-2` sur la rangée. `min-h-14` reste : une rangée d'une ligne garde ses 56 px.

### D9. Preuves

jsdom ne met rien en page. Les tests vérifient les textes, les noms accessibles et les classes qui portent la correction ; le rendu se mesure dans le navigateur (section 5). `resources/js/tests/worst-case.ts` porte les pires valeurs, communes aux tests des pages.

La passe navigateur remplace les props dans la réponse HTML : le jeu de démonstration n'a ni nom long ni handicap négatif, et l'agrandir changerait les valeurs citées par la carte du skill.

### D10. Pas d'ADR

Aucun motif d'architecture nouveau, aucune dépendance.

## Risks / Trade-offs

- [Trois joueurs comme Jean-Paul, Jean-Pierre et Jean-Alain donnent « JEA…A », « JEA…I » et « JEA…A »] → accepté : il faut trois prénoms composés sur la même carte. Le nom complet reste annoncé, et le classement au-dessus les montre.
- [`virtual-match` déplace le calcul des cinq lettres dans une fonction `shortName` et ajoute la date sous le nom] → conflit à la fusion dans `round-scorecard.tsx`. Celui qui arrive en second garde `scorecardNames` et la date. La carte combinée hérite alors de la règle, que sa spec devra citer.
- [`virtual-match` remplace l'exigence « Mise en page de la page Rounds »] → ce changement n'y touche pas : ses règles sont des exigences ajoutées, qu'aucun des deux archivages n'écrase.
- [À 320 px, face à un gagnant au nom long, un mot de 12 lettres du parcours peut se couper en deux] → accepté : il se lit en entier.
- [Un nom de parcours de plus de 100 caractères lu par l'IA] → `maxLength` ne raccourcit pas une valeur déjà là. L'écran de fin de GSPro n'affiche pas de nom aussi long.

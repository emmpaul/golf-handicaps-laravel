# Proposition : retirer le code PHP mort et regrouper les doublons

## Why

`app/` et `database/` gardent du code que seuls des tests appellent (`RoundList::get($limit)`, `WorkerHeartbeat::isFresh()`), des membres du squelette Laravel et quelques calculs écrits deux ou trois fois. Ce code égare : modifier la limite de `RoundList` ne change pas l'accueil, qui lit `LatestRound`.

La page Rounds relit aussi tous les scores pour additionner un brut que les statistiques du joueur gardent déjà.

Les 47 constats de l'audit du 25 décembre 2026 (issue #93) ont été revérifiés sur le commit ce4c118. Le changement complet a été essayé dans une copie jetable : lint, Larastan, jscpd, Pest et Vitest étaient verts, pour environ 330 lignes nettes en moins. Sur 47 adresses de la base de démonstration, les données reçues par les pages n'ont perdu que deux clés, `name` et `source`, que rien ne lit.

## What Changes

- **Liste des rounds** : le brut vient de `player_round_stats`, avec une requête de moins, et `RoundList::get()` perd sa limite (L11-1, L11-2, L11-7, L11-8, X-miroir-php-ts-5, X-miroir-php-ts-11, X-code-mort-php-5). **Seul effet visible** : si un joueur d'un round n'avait pas ses statistiques, la page Rounds répondrait par une erreur au lieu d'afficher son brut sans gagnant net. L'ADR 0010 énonce la garantie.
- **Rounds et imports** :
  - une seule projection des trous et des coups, une seule extraction OUT / IN / TOT, un seul maximum de joueurs (X-doublons-semantiques-7, X-doublons-semantiques-18, L11-6, L10-4, L11-5, L11-3) ;
  - `RoundCardRequest` sert telle quelle à la création et à la correction (X-code-mort-php-18, X-doublons-semantiques-20) ;
  - `Import::round()`, `PendingImports::query()`, `updated_at` écrit à la main, la date d'envoi inventée et le retour d'`UpdateRound` partent (L06-2, L09-1, L08-1, L09-4, L10-7).
- **Handicaps, joueurs et parcours** :
  - `Whs::playingHandicap()`, `HandicapIndex::$provisional`, la seconde fenêtre de 20 rounds et une garde sans effet partent (X-code-mort-php-14, L07-1, L08-2, L08-7) ; `RecomputePlayerStats` dédoublonne par `array_unique` (L07-3) ;
  - le tri des joueurs par `id` après leur nom unique et le retour de `RenamePlayer` partent (X-doublons-semantiques-10, L10-7) ;
  - la clé `source` de la page Parcours, `nullableInt()`, trois gardes redondantes, un aller-retour de collection et une note en double partent (L07-2, X-doublons-semantiques-12, L07-4, L04-5, L05-7).
- **HTTP** : un seul helper de toast de succès, dans `Controller` (L04-2, L04-3) ; la donnée partagée `name`, les membres de `HandleInertiaRequests` égaux au parent, `rules()` vide et les phrases du gabarit partent (L05-1, L05-2, L05-3, L05-5, L04-4).
- **Socle** : la commande `inspire`, la règle de mot de passe, `isFresh()`, des gardes de `PerfProbeStatistics`, des notes en double sur le SDK d'IA et des restes de migrations, de seeders et de fabriques partent (L03-4, L06-1, L06-5, X-code-mort-php-6, L06-4, L06-6, L06-7, L04-6, L05-6, L14-2, L14-3, L14-4, L14-7, L14-8, L15-1).

Les sept points « À trancher » sont réglés dans `design.md` : celui du brut par le mainteneur, les six autres selon la contre-vérification de l'issue.

Un constat est écarté : l'état `manual()` de `CourseRatingFactory` (X-code-mort-php-10) reste. `development-seed-data` exige une rating fabriquée « dans chacun des huit états de la recherche ».

Non-objectifs :

- les retouches que l'issue ne cite pas, même voisines : `nullableString()`, `(int)` sur `color_slot` dans les autres Queries, `sidebarOpen` dans `global.d.ts` ;
- les doublons entre tests PHP, dans l'issue #95 : ce qu'elle dit de `RoundListTest` y sera sans objet ;
- le reste de l'issue #99. BUG-7 et BUG-8, deux erreurs de la même phrase d'`ARCHITECTURE.md`, sont corrigées ici, puisque `RoundList::get(1)` disparaît.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `rounds` : une exigence ajoutée, « Brut tiré des statistiques du joueur ». « Liste des rounds » ne change pas.

« Dernier round » de `home-dashboard` ne change pas non plus. Son scénario « Même jour » est déjà prouvé sur `LatestRound` par `HomePageTest`.

## Impact

- **Code** : `app`, `bootstrap/app.php`, `database`, `routes/console.php` supprimé, les types et données de test TypeScript des deux clés retirées, les tests PHP, l'ADR 0006, l'ADR 0010, `ARCHITECTURE.md`, `CHANGELOG.md`.
- **Base** : aucun schéma ne change. Les migrations éditées ne perdent que des commentaires et une ligne redondante de `down()` ; celles déjà appliquées ne sont pas rejouées.
- **Accès et confidentialité** : rien ne change. Chaque page garde le code d'accès partagé, et aucune donnée n'est envoyée ailleurs.
- **Dépendances** : aucun paquet ne change. Les quatre changements ouverts ont toutes leurs tâches cochées. `virtual-match` modifie `rounds` sans toucher « Liste des rounds » ni la nouvelle exigence.
- **Retour arrière** : annuler la pull request, ou redéployer l'image précédente par `IMAGE_TAG`. La même base sert aux deux versions.

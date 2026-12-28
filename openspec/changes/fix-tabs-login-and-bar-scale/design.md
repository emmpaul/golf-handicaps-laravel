# Design : onglet actif, en-tête Handicaps, connexion et échelle des barres

## Context

Voir `proposal.md` pour le besoin. Les chemins sont sous `resources/js/`.

- `PlayerTabs` fait une visite partielle : la réponse ne contient que les props nommées par `only`. Ses deux pages, `pages/handicaps/index.tsx` et `pages/handicaps/computation.tsx`, omettent `players`, d'où viennent l'index, la tendance et la marque provisoire. `HandicapController` lit `PlayerStandings` à chaque requête, même partielle, pour choisir le joueur.
- Au chargement, Inertia 3.9.1 ajoute le fragment à l'adresse de la page (`page.setUrlHash`), donc `usePage().url` vaut `/rounds#x`. Un fragment tapé sur une page déjà ouverte ne change pas cette valeur sur le moment, mais `handlePopstateEvent` écrit dans l'entrée d'historique une adresse absolue (`url.href`). Quand l'utilisateur revient sur cette entrée, par « précédent » puis « suivant » ou depuis un round, `usePage().url` vaut une adresse avec son origine, `http://localhost/rounds#x` par exemple.
- Quatre fichiers de l'interface extraient le chemin de cette adresse. `sections.ts` et `page-top-row.tsx` coupent à `?` et à `#`. `nav-link.tsx` et `app-layout.tsx` ne coupent qu'à `?` : le premier visite et précharge sa propre page, le second rejoue l'entrée de page. Les deux effets ont été reproduits par un test jetable. Aucun des quatre ne retire l'origine : sur l'adresse absolue de l'historique, l'onglet perd `aria-current` et son libellé, le toucher redemande la page et l'entrée de page se rejoue. `lib/photo-sync.ts` et `lib/single-write.ts` lisent déjà `new URL(…).pathname`, juste dans tous les cas.
- Le `<Form>` d'Inertia garde ses erreurs pendant un nouvel envoi et ne les efface qu'à la réponse. `FormStatus` cache le refus dès que l'attente s'affiche.
- `DifferentialBars` prend le maximum de `history`, puis ne dessine que `history.slice(0, 20)`.

## Goals / Non-Goals

**Goals:**

- Corriger la cause de chaque défaut, sans composant ni option de plus.
- Donner aux composants et au layout une seule lecture du chemin d'une adresse Inertia.

**Non-Goals:**

- Changer `FormStatus`, qui sert aussi à des formulaires hors du périmètre.
- Changer le serveur, `photo-sync.ts`, `single-write.ts` ou `offline-banner.tsx`.

## Decisions

### D1. `players` dans `only` des deux pages

La page Handicaps demande `['players', 'selectedPlayerId', 'history', 'scoringStats']`, la page de calcul `['players', 'selectedPlayerId', 'computation']`. La réponse grossit de la liste des joueurs, déjà lue par le serveur : aucune requête SQL de plus.

Écarté : retirer `only`. La visite relirait aussi les props partagées, et une prop ajoutée plus tard à la page partirait à chaque changement de joueur. Écarté aussi : tirer l'index de l'historique dans le navigateur, une seconde source pour une valeur que le serveur donne.

### D2. `pagePath(url)` dans `lib/sections.ts`

La fonction rend le seul chemin : `new URL(url, 'http://localhost').pathname`. L'origine, la requête et le fragment sont ignorés. La base ne sert qu'à lire une adresse relative et n'apparaît jamais dans le résultat. `inSection`, `NavLink`, `AppLayout` et `PageTopRow` l'emploient. Le bogue vient de copies qui ne coupaient pas pareil ; une cinquième copie corrigée le laisserait revenir.

Écarté : couper à `?` et à `#`, comme `inSection` aujourd'hui. L'adresse absolue de l'historique rendrait `http://localhost/rounds`, différent de `/rounds`.

`offline-banner.tsx` garde sa coupe à `#` seul : la clé d'une copie hors ligne contient la requête, que `pagePath` retire. Sur l'adresse absolue de l'historique, il ne trouve donc pas la copie : son heure manque hors ligne, et le bandeau entier si l'appareil se croit en ligne. Ce défaut existe déjà et reste hors du périmètre (voir `proposal.md`).

### D3. Un refus lu une fois dans la page de connexion

`login.tsx` calcule `const refusal = processing ? undefined : errors.passcode`. `aria-invalid` et `aria-describedby` en dépendent. `FormStatus` continue de recevoir `errors.passcode` : il cache déjà le refus pendant l'attente.

Écarté : effacer les erreurs à l'envoi, comme `ManualRatingForm`. Si le réseau tombe, l'ancien refus ne reviendrait pas, alors qu'il reste vrai.

### D4. L'échelle se calcule sur les barres

`largest` prend le maximum de `bars`, les 20 rounds dessinés, avec le même plancher de 1,0 (10 dixièmes) qu'aujourd'hui. Ce plancher évite une division par zéro et une barre de 110 px pour un différentiel de 0,1.

## Risks / Trade-offs

- [Un test de `only` prouve la demande, pas ce que l'écran affiche] → la passe navigateur enregistre un round pendant que la page est ouverte, puis compare l'en-tête à celui d'un rechargement complet.
- [Sous Vitest, le compilateur React garde l'élément `<Form>` de `Login`, qui n'a pas de props : un `rerender` seul ne montre pas un nouvel état simulé] → le test du champ donne cet état par un contexte React. Essayé dans un fichier jetable : il échoue sur `aria-invalid` avec le code actuel et passe avec D3.
- [La bordure ambre du champ disparaît pendant « Connexion… »] → voulu : elle signale le refus, qui n'est plus affiché.
- [Les hauteurs changent pour un joueur de plus de 20 rounds] → c'est la correction ; les valeurs écrites au-dessus des barres ne bougent pas.

Aucune ADR : aucune décision d'architecture.

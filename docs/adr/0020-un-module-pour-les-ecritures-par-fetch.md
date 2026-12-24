# 0020. Un module pour les écritures par `fetch`

## Statut

Acceptée, 2026-12-24 (changement OpenSpec `single-fetch-write`).

## Contexte

Deux écritures partent par `fetch`, hors des visites Inertia : la sauvegarde automatique d'une correction et la file des photos. Chacune relisait le jeton de sécurité, traduisait les réponses et devait penser à oublier les pages préchargées. Trois défauts en venaient (issue GitHub 79) : une correction envoyée en quittant l'écran n'oubliait rien, une photo gardée partie d'un autre écran non plus, et un jeton périmé (419) arrêtait la sauvegarde pour de bon alors que la file le renouvelait.

Inertia oublie les pages préchargées après ses propres visites, pas après un `fetch`. L'ADR 0018 laisse ces deux envois hors de `lib/single-write.ts`.

## Alternatives

- **Rendre la `Response`** à l'appelant : chacun relirait les statuts, et l'oubli redeviendrait son affaire.
- **Une issue de plus pour le second 419** : il se traite comme une panne du serveur, et la file s'arrête dans les deux cas.
- **Étendre `lib/single-write.ts`** : l'ADR 0018 l'exclut, ces envois n'ont pas les rappels d'une visite.
- **Corriger l'oubli chez chaque appelant** : les deux défauts partiraient, mais le prochain envoi par `fetch` pourrait refaire l'erreur.

## Décision

- **Un module, `resources/js/lib/fetch-write.ts`.** Toute écriture d'une page par `fetch` y passe, présente et future. Lui seul lit le témoin `XSRF-TOKEN`.
- **Quatre issues**, et une promesse jamais rejetée : `accepted` (2xx), `login` (401), `refused` (autre refus, avec le statut et le corps JSON, `null` s'il est illisible) et `failed` (5xx, réseau, délai dépassé, second 419).
- **Le module oublie les pages préchargées** sur `accepted`, avant de rendre l'issue. L'état de l'appelant ne compte pas.
- **Un 419 : un renouvellement, un renvoi.** Un `GET` de la page courante repose le témoin, puis l'écriture repart une seule fois. Le corps est une fonction, relue à chaque envoi : un renvoi ne doit pas effacer une modification plus récente.
- **Le premier `fetch` part dans l'appel même** : sur `pagehide`, un envoi différé serait perdu.
- **Chaque appelant garde** son délai, ses réessais, sa file, son verrou, `keepalive`, la limite de temps et sa réaction à l'issue.

## Conséquences

- Un nouvel envoi par `fetch` n'a à connaître ni le jeton, ni le 419, ni les pages préchargées.
- Les en-têtes, le 419 et l'oubli se testent une fois, dans `resources/js/lib/fetch-write.test.ts`.
- `failed` ne dit pas si le serveur a fait l'écriture : un appelant qui réessaie envoie une écriture qui peut être répétée sans dommage (clé d'envoi d'une photo, carte entière d'une correction).
- Un 419 permanent coûte trois requêtes par essai.
- Le service worker garde ses propres `fetch`, hors de cette règle.

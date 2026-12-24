# Design : un seul module pour les écritures par `fetch`

## Context

Voir `proposal.md` pour le besoin. Les faits ci-dessous ont été vérifiés dans le dépôt, dans Inertia 3.9.1 et dans le Laravel installé. Une ébauche de D1 à D4, retirée depuis, a passé le lint, la recherche de doublons et tous les tests du front. Seules deux fausses versions du routeur ont dû recevoir `flushAll`, et le `setup()` d'`autosave.test.ts` remplacer `fetch` globalement.

| Réponse                                     | `autosave.ts`                            | `photo-queue.ts`                  |
| ------------------------------------------- | ---------------------------------------- | --------------------------------- |
| succès                                      | enregistré, `router.flushAll()` si l'écran est ouvert | photo effacée, aucun oubli |
| 401                                         | arrêt                                    | arrêt, `/login`                   |
| 419                                         | arrêt                                    | `GET` de la page, puis un essai   |
| 409                                         | arrêt, message du serveur                | arrêt                             |
| 413, 422                                    | arrêt                                    | photo effacée, refus affiché      |
| autre 4xx                                   | arrêt                                    | arrêt                             |
| 5xx, réseau coupé                           | nouvel essai 5 s plus tard               | arrêt                             |
| pas de réponse                              | aucune limite                            | arrêt après 60 s par requête      |

- `dispose()` envoie la correction en attente puis pose `stopped`. `settle()` sort sur `stopped` avant `router.flushAll()` : c'est le premier bogue.
- `sendPendingPhotos()` recharge la liste sur `/import` seulement et n'oublie jamais les pages préchargées : c'est le second.
- `router.flushAll()` oublie aussi les préchargements en cours : leur réponse n'est plus gardée.
- Laravel pose le témoin `XSRF-TOKEN` sur la réponse de tout `GET` d'une page. `RequirePasscode` passe avant le contrôle du jeton : une session fermée donne 401, jamais 419.
- Laravel accepte sans lire le jeton une écriture qui porte `Sec-Fetch-Site: same-origin`. Un vrai 419 ne vient donc que d'un navigateur qui n'envoie pas cet en-tête.
- La sauvegarde et la file sont les deux seuls appels à `fetch` de `resources/js`.

## Goals / Non-Goals

**Goals :**

- Un appelant reçoit une issue. Il ne lit ni le jeton, ni les en-têtes, ni le 419, et ne peut pas manquer l'oubli.

**Non-Goals :**

- Déplacer le délai, les réessais, la file, le verrou ou le choix de `keepalive` : ils restent chez les appelants.
- Couvrir le service worker, qui a ses propres `fetch`.

## Decisions

### D1. Un module, quatre issues

`resources/js/lib/fetch-write.ts` :

```ts
export type FetchWriteOutcome =
    | { kind: 'accepted' }
    | { kind: 'login' }
    | { kind: 'refused'; status: number; reply: unknown }
    | { kind: 'failed' };

export function fetchWrite(
    action: { url: string; method: 'post' | 'put' },
    options: {
        /** Lu à chaque envoi. Un texte part en `application/json`. */
        body: () => string | FormData;
        keepalive?: boolean;
        /** Limite de chaque requête ; sans elle, aucune. */
        timeoutMs?: number;
    },
): Promise<FetchWriteOutcome>;
```

- `accepted` : toute réponse 2xx. `login` : 401. `failed` : 5xx, réseau, délai dépassé ou second 419. `refused` : tout autre statut, avec le corps JSON, `null` s'il est illisible.
- La promesse n'est jamais rejetée.
- `action` est ce que rendent `store()` et `ImportCorrectionController(id)` de Wayfinder.
- Les en-têtes sont ceux de la file : `Accept: application/json`, `X-Requested-With` et `X-XSRF-TOKEN`, ce dernier absent sans témoin. La sauvegarde y gagne `X-Requested-With`, sans effet sur la réponse : `Accept` demande déjà du JSON.
- Le premier `fetch` part dans l'appel même, sans attente avant lui : sur `pagehide`, un envoi différé serait perdu.

Écarté :

- **Rendre la `Response`** : chaque appelant relirait les statuts, et l'oubli redeviendrait son affaire.
- **Une issue de plus pour le second 419** : le mainteneur demande de le traiter comme une panne du serveur, et la file s'arrête dans les deux cas.
- **Étendre `lib/single-write.ts`** : l'ADR 0018 l'exclut, ces envois n'ont pas les rappels d'une visite.

### D2. Le module oublie les pages préchargées

`router.flushAll()` part sur `accepted`, avant que l'issue soit rendue. L'état de l'appelant ne compte donc plus. Sur l'écran Importer, l'oubli précède `router.reload`.

Écarté : déplacer l'oubli avant `if (stopped)` dans `settle()` et l'ajouter à `sendPendingPhotos()`. Les deux bogues partiraient, mais le prochain envoi par `fetch` pourrait refaire l'erreur.

### D3. Le 419 : un renouvellement, un renvoi, un corps relu

Sur un 419, le module fait un `GET` de `window.location.href`, comme la file aujourd'hui, puis renvoie l'écriture une fois avec le témoin relu. Si le `GET` échoue, l'issue est `failed`.

`body` est une fonction parce qu'un renvoi peut arriver après un envoi plus récent. Exemple : la correction A reçoit un 419 ; pendant le `GET`, l'utilisateur fait la modification B et quitte l'écran, donc B part aussitôt avec `keepalive`. Si le renvoi portait encore A, il pourrait passer après B et l'effacer. `autosave.ts` donne donc `latest`, et retient le texte réellement envoyé pour mettre `saved` à jour. La file donne toujours le même `FormData`.

Écarté : annuler le renvoi quand un envoi plus récent est parti. Il faudrait un signal de plus entre l'appelant et le module, pour le même résultat.

### D4. Ce que garde chaque appelant

- **`autosave.ts`** : `accepted` donne « Enregistré » ; `failed` donne « Modifications non enregistrées » et un essai 5 s plus tard ; `login` et `refused` arrêtent la sauvegarde, avec le message du serveur pour un 409. `settle()` sort toujours sur `stopped` : un écran quitté ne réessaie rien. L'indicateur ne change pas pendant le renouvellement. L'option `fetch` de `createCorrectionAutosave` disparaît.
- **`photo-queue.ts`** : `accepted` donne `sent`, `login` donne `login`, `failed` donne `stop`. Pour `refused`, 422 et 413 effacent la photo, tout autre statut arrête l'envoi. La file passe `timeoutMs: 60_000`.

### D5. Tests

| Test                                                                          | Devenir                                                                                  |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `photo-queue.test.ts`, les deux tests du 419 et l'assertion des en-têtes      | passent d'abord sans modification sur le nouveau code, puis vont dans `fetch-write.test.ts` |
| `autosave.test.ts`, « autosave and the prefetch cache »                       | va dans `fetch-write.test.ts` ; reste le test du premier bogue, écran quitté             |
| `import-show.test.tsx`, qui lit `X-XSRF-TOKEN` sur l'envoi de l'écran         | reste : il prouve le branchement                                                         |
| délai, réessai, `keepalive`, pause, file, 60 s, verrou                        | restent, assertions inchangées                                                           |

L'issue 79 demande ces déplacements : « Les cas d'en-têtes, de 419 et d'oubli se testent une fois, sur le module. »

### D6. ADR 0020

Le module devient la règle de toute écriture par `fetch` des pages, présente et future. `docs/adr/0020-un-module-pour-les-ecritures-par-fetch.md` la porte, dans le même lot que le module. Les ADR 0016 et 0018 restent vraies et ne changent pas.

## Risks / Trade-offs

- [L'import rouvert avant la réponse du serveur montre encore l'ancienne carte, et un 419 allonge cette attente de deux requêtes] → déjà le cas aujourd'hui, le temps d'une requête. Attendre la réponse avant de quitter l'écran bloquerait la navigation.
- [Onglet fermé ou application tuée pendant un 419 : la correction est perdue] → aucun code ne tourne plus. La proposition l'exclut.
- [Le renvoi peut partir pendant « Enregistrement du round… »] → comme tout envoi déjà en route. L'`UPDATE` conditionnel de `SaveImportCorrection` refuse une correction arrivée après le round, sans rien modifier.
- [Un 419 permanent fait trois requêtes à chaque essai, toutes les 5 s] → même cadence qu'une panne du serveur, choisie par le mainteneur ; elle cesse quand l'écran se ferme.
- [La file traitait un 2xx autre que 200 ou 201 comme un arrêt ; il compte désormais comme un succès] → `POST /imports` ne rend que 200 ou 201 à la file.
- [La file n'attend plus la fin du corps d'une réponse acceptée] → le statut suffit : l'import existe, et la clé d'envoi écarte tout doublon.

## Migration Plan

Aucune migration. Déploiement par l'image habituelle ; retour arrière en annulant les commits.

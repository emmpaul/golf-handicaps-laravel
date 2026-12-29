# Design

## Context

Le motif et le périmètre sont dans `proposal.md`. Trois mécanismes décident de ce qu'on peut retirer :

- **Laravel fusionne ses défauts** (`LoadConfiguration`). Un fichier absent est remplacé par celui du cadriciel. Un fichier présent est fusionné au premier niveau, et un niveau plus bas pour `auth` (`guards`, `providers`, `passwords`), `cache.stores`, `database.connections`, `filesystems.disks`, `logging.channels`, `mail.mailers` et `queue.connections`. Une connexion gardée remplace en entier celle du cadriciel.
- **Les paquets fusionnent au premier niveau seulement** (`mergeConfigFrom` : `ai`, `inertia`, `octane`). `'ssr' => ['enabled' => false]` remplace donc tout le bloc `ssr` du paquet.
- **`TestCase::loadConfigUnder()` relit le fichier seul**, sans fusion.

Le retrait complet a été essayé sur 81533b6 puis annulé. La configuration chargée a été comparée clé par clé sous trois environnements : le `.env` local, aucune variable, et les variables de production.

## Goals / Non-Goals

**Goals :**

- Ce qui reste dans `config/` est un choix du projet, ou un bloc gardé pour une raison écrite ici.
- Chaque écart de la configuration chargée est connu d'avance (D2).

**Non-Goals :**

- Un test qui compare `config/` aux défauts : il rougirait à chaque montée de version, sans signaler de faute.

## Decisions

### D1. SSR coupé dans `config/inertia.php`, réduit à cette clé

```php
return [

    'ssr' => [
        'enabled' => false,
    ],

];
```

Les autres clés de `ssr` disparaissent de la configuration chargée. Sans effet : `HttpGateway` rend la main dès que `ssr.enabled` est faux, et chaque lecture a un défaut dans le code du paquet. `pages` et `testing` reviennent du paquet avec les mêmes valeurs.

- *Supprimer le fichier* (L12-2) : le défaut du paquet est `true`, le bogue reste.
- *`INERTIA_SSR_ENABLED=false` dans `.env.example`* : ni la production ni un `.env` existant ne le recevraient.

Le test pose un fichier « hot » temporaire par `Vite::useHotFile()`, jamais `public/hot`, qui peut appartenir à un `make dev` en cours. `Http::preventStrayRequests()` est déjà actif dans `tests/Pest.php` : l'appel de rendu lève `StrayRequestException`, et `/login` répond 500. Constaté avant le correctif, 200 après.

Avec un vrai `make dev`, la suite passe de 149 échecs à 5. Les cinq restants sont ceux de `FontLoadingTest`, qui cherche la feuille compilée et reçoit l'adresse du serveur de développement. Ils sortent du périmètre.

### D2. Écarts attendus de la configuration chargée

Tout autre écart est une erreur à corriger.

Retrait dans `config/` :

| Clé | Avant | Après | Pourquoi c'est sans effet |
| --- | --- | --- | --- |
| `inertia.ssr.enabled` | `true` | `false` | **Voulu** (D1) |
| `inertia.ssr.url` | `http://127.0.0.1:13714` | absente | SSR coupé |
| `inertia.pages.ensure_pages_exist` | absente | `false` | défaut du code du paquet |
| `auth.defaults.passwords` | absente | `users` | aucun compte |
| `cache.stores.file.lock_path` | `…/cache/locks` | `…/cache/data` | magasin `file` jamais choisi |
| `mask_bindings_in_exception_messages` de `sqlite`, `mysql`, `mariadb`, `sqlsrv` ; `pragmas` et `prefix_indexes` de `sqlite` | absentes | défauts | connexions jamais ouvertes |
| `database.redis.{default,cache}.command_retries` | absentes | `0` | pas de Redis |
| `logging.channels.slack.username` | nom de l'application | `Laravel Log` | canal jamais choisi |
| `queue.connections.sqs.overflow.*` | absentes | défauts | pas de SQS |
| `services.postmark.key` | `null` | remplacée par `token`, `null` | aucun lecteur |
| `mail.from.name`, si `MAIL_FROM_NAME` manque | nom de l'application | `Example` | aucun courriel |
| `filesystems.disks.public.url`, si `APP_URL` manque | `http://localhost/storage` | `/storage` | disque jamais nommé |

Retrait dans `.env.example`, pour un `.env` neuf :

| Clé | Avant | Après |
| --- | --- | --- |
| `broadcasting.default` | `log` | `"null"` (aucune diffusion) |
| `logging.deprecations.channel` | `null` | `"null"` : `HandleExceptions` lit les deux de la même façon |
| `hashing.bcrypt.rounds`, `mail.mailers.smtp.port` | chaînes `"12"`, `"2525"` | les mêmes nombres, en entiers |
| clés AWS de `ai`, `cache`, `filesystems`, `queue`, `services` | chaînes vides, région `us-east-1` | `null` |

Doivent rester **identiques** : `database.default`, `database.connections.pgsql.*`, `cache.default`, `cache.prefix`, `queue.default`, `queue.connections.database.*` (dont `retry_after` 450), `queue.heartbeat_path`, `filesystems.disks.{local,photos}.*`, toutes les clés de `session` et d'`octane`, `ai.*` (`.env` inchangé).

### D3. `config/octane.php` garde `listeners`, `warm` et `flush`

Seules partent les sections `tables`, `cache` et `roadrunner`, les trois écouteurs commentés et leurs imports. L'ADR 0015, `ARCHITECTURE.md` et `WorkerRequestIsolationTest` renvoient à ces écouteurs et à la liste `flush` : ce sont eux qui empêchent une session de passer d'un visiteur à l'autre.

- *Réduire le fichier à `server`* (option de L12-8) : environ 175 lignes de plus en moins, mais une protection d'accès ne se lirait plus dans le dépôt, et trois textes seraient à reprendre.

### D4. `config/session.php` garde ses clés égales au défaut

Seuls `files` et `store` partent. `loadConfigUnder('session', …)` charge le fichier sans les défauts du cadriciel : sans `same_site`, `http_only`, `table` ou `driver` dans le fichier, `SessionCookieTest` testerait une configuration tronquée. `cookie`, `secure`, `encrypt`, `lifetime` et `serialization` diffèrent du cadriciel. Perdre `cookie` changerait le nom du témoin et déconnecterait tout le groupe ; perdre `serialization` ferait repasser les sessions de `json` à `php`.

### D5. La durée et le chiffrement ne sont plus masqués dans les tests

Trois gestes, dans le même commit : retirer `SESSION_LIFETIME` de `phpunit.xml`, le commenter dans `.env.example`, retirer `SESSION_ENCRYPT` de `.env.example`. Essayé avec les défauts mis à 120 et `false` dans `config/session.php` :

- avec un `.env` qui porte encore ces lignes, les six tests de `SessionLifetimeTest` et `SessionStorageTest` restent verts ;
- avec le nouveau `.env.example`, deux rougissent, un par fichier. C'est le cas de la CI, qui copie `.env.example`.

Sur un poste déjà installé, les vieilles lignes du `.env` continuent de masquer les défauts. L'apply n'y touche pas : le journal des changements dit lesquelles retirer. La preuve se fait avec un `.env.testing` jetable, que Laravel lit à la place du `.env` quand `APP_ENV=testing`. Ce nom n'est pas dans `.gitignore` : l'effacer avant tout commit.

### D6. ADR 0005 complétée, pas de nouvelle ADR

L'ADR 0005 rassemble les écarts au squelette « pour qu'un écart ne passe pas pour un oubli » : la règle y a sa place. Son index ne change pas.

## Risks / Trade-offs

- [Une montée de version de Laravel change un défaut que le projet ne fixe plus] → Seules des clés sans lecteur, ou égales au défaut, sont retirées ; les choix qui comptent (durée, chiffrement, `retry_after`, masquage SQL) restent écrits et testés.
- [Le journal de production dépend désormais du défaut du cadriciel] → Le canal `stderr` et la lecture de `LOG_LEVEL` y sont identiques. La pile de fumée le prouve par `config:show` et `docker logs`.
- [Un `config:show` affiche des secrets] → Les relevés vont dans un dossier temporaire hors du dépôt, effacé en fin de section, jamais recopiés dans un compte rendu.

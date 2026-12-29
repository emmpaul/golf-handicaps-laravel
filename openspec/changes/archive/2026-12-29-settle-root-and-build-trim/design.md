# Design

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés dans le dépôt le 2026-12-29 :

- **Archive.** `git archive v0.5.0` ne contient pas `CHANGELOG.md`, que le `.gitattributes` de ce tag exclut ; `git archive HEAD` le contient. La 0.5.0 est la dernière version publiée.
- **Réglages qui restent.** `OCTANE_SERVER=frankenphp` (`Dockerfile`) est aussi le défaut de `config/octane.php`. `SESSION_DRIVER`, `QUEUE_CONNECTION` et `CACHE_STORE` (`docker-compose.yml`) valent `database`, le défaut de Laravel.
- **`DB_CONNECTION` n'est pas égal au défaut**, contrairement à ce que dit l'issue : `docker-compose.yml` met `pgsql`, et le défaut de Laravel est `sqlite`. `config/database.php` n'écrit plus de défaut depuis `drop-default-config-blocks`.
- **Service worker.** Un script jetable a ouvert `/login` une fois et lu l'état dans la page, avec le vrai `public/sw.js`, puis sans `clients.claim()` :

| Départ | `public/sw.js` actuel | Sans `clients.claim()` |
| --- | --- | --- |
| Profil gardé d'une passe précédente | `controller` = `/sw.js` | `controller` = `/sw.js` |
| Ni service worker ni cache | `controller` = `/sw.js` | `controller` nul après 5 s, alors que `active` = `/sw.js` |

Seul le départ vide distingue les deux. L'activation actuelle est correcte.

## Goals / Non-Goals

**Goals :**

- Chaque phrase corrigée est vraie aujourd'hui et se vérifie par une commande.
- La prochaine passe qui touche au service worker trouve la bonne preuve dans la carte du skill.

**Non-Goals :**

- Un test Vitest de l'activation : jsdom n'a pas de service worker, et l'ADR 0016 confie ce câblage à la passe navigateur.
- Un relevé de tous les réglages égaux à un défaut.

## Decisions

### D1. Texte de la puce de l'ADR 0005

À ajouter dans « Décision », juste après la puce « `config/` ne garde que ce que le projet choisit » :

> - **La racine, le build, la stack et la CI suivent la règle de `config/`**, décidé le 2026-12-29 (`settle-root-and-build-trim`). Un fichier ou un réglage du gabarit sans effet, ou égal au défaut de l'outil, est retiré : `pint.json` (son seul réglage est le défaut de Pint), `public/.htaccess` (le serveur est Caddy), `.npmrc` (PNPM ignorait son seul réglage) et les crochets de `create-project` dans `composer.json` (le projet est déjà créé). Une mise à jour du squelette qui les remet se corrige de même. Restent exprès, bien qu'égaux au défaut : `OCTANE_SERVER` dans le `Dockerfile`, `SESSION_DRIVER`, `QUEUE_CONNECTION` et `CACHE_STORE` dans `docker-compose.yml`, pour qu'un défaut qui change ne change pas la production. `DB_CONNECTION` y reste parce qu'il diffère du défaut de Laravel, `sqlite`. Ailleurs, lire une valeur égale au défaut ne dit pas que le projet l'a choisie.

Deux écarts avec le texte de l'issue. `DB_CONNECTION` a sa propre phrase : le dire redondant inviterait à le retirer, et la production chercherait une base SQLite. La dernière phrase, reprise de la puce de `config/`, évite de présenter la liste comme complète : le `Dockerfile` fixe aussi `APP_ENV` et `APP_DEBUG` à leur défaut, et `backup` fixe `PGPORT`.

Pas de nouvelle ADR : la règle existe, sa portée s'étend. Le statut de l'ADR et l'index ne changent pas.

### D2. D8 archivé : une phrase

« Aucune décision d'architecture n'est prise. » était déjà fausse à sa date, puisque les « Goals » du même document posent la règle. C'est le cas où le projet corrige une archive (`restore-over-par-cell-proof`, D2). Elle devient :

> La règle des « Goals » étend celle que l'ADR 0005 pose pour `config/` ; l'ADR la porte depuis `settle-root-and-build-trim`.

« Trois ADR changent d'une phrase » reste : c'est ce que la pull request #112 a fait. L'issue proposait « quatre » quand la pull request était encore ouverte.

### D3. La preuve va dans la carte du skill, pas dans la tâche 6.2

La tâche 6.2 est faite, cochée et archivée : personne ne la suivra plus, et y écrire une autre preuve dirait faite une vérification qui ne l'a pas été. `drop-default-config-blocks` (D3, D4) a tranché de même. `access.md`, « Gotchas », reçoit cette puce après celle du mode hors ligne :

> - Première page prise en main par le service worker : `controller` non nul ne prouve rien dans un profil déjà utilisé, et `make dev-stop` garde le profil de `make browser`. Partir de rien, par un script jetable comme ci-dessus mais sans `setBypassServiceWorker`, car `drive` n'a pas de commande pour cela. Sur `/offline.html`, qui n'enregistre pas de service worker, appeler `unregister()` sur chaque enregistrement et `caches.delete()` sur chaque cache, puis fermer tous les onglets de l'application, un onglet vide restant ouvert. Ouvrir `/login` une seule fois : sans recharger ni naviguer, `navigator.serviceWorker.controller` devient non nul en moins de 5 s, et `registration.active.scriptURL` finit par `/sw.js`. Si `clients.claim()` manque, `active` est là mais `controller` reste nul.

- *Effacer le profil dans `make dev-stop`* : la session et les réglages d'une passe se perdraient à chaque arrêt, pour un seul scénario.

## Risks / Trade-offs

- [Un onglet de l'application resté ouvert garde l'ancien service worker, et la preuve redevient verte à tort] → la puce demande de fermer tous les onglets, et la tâche 2.1 essaie la mutation.
- [La mutation de `public/sw.js` reste dans l'arbre] → la tâche 2.1 la retire et le prouve par `git diff`.
- [Le scénario de la 0.6.0 ne se vérifie en entier qu'à sa publication] → `git archive HEAD` applique dès maintenant les règles que le tag portera.

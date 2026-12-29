# 0005. Écarts au squelette

## Statut

Acceptée, 2026-10-27 (changement OpenSpec `project-skeleton-and-quality-gates`). Remplacée en partie par 0017 : le skill `verify-golf-handicaps` prend la place de la passe `browser-use`.

## Contexte

Le projet est monté selon le squelette Laravel du mainteneur (`SKELETON.md`). Le squelette vise une application avec comptes, rôles et personnel ; celle-ci sert un groupe d'amis qui partage un code d'accès, importe des cartes de score par l'IA et se déploie sur un seul serveur. `docs/PORT_TO_LARAVEL.md` liste les écarts tranchés le 2026-10-27, et les décisions du mainteneur dans la proposition de `project-skeleton-and-quality-gates` en ajoutent trois. Cette ADR les rassemble pour qu'un écart ne passe pas pour un oubli.

## Alternatives

- **Suivre le squelette à la lettre** : des tables, des paquets et un pipeline de publication que rien n'utilise.
- **Noter les écarts seulement dans `docs/PORT_TO_LARAVEL.md`** : ce brief sert à écrire les propositions et vieillit avec elles ; une décision d'architecture a sa place dans une ADR.

## Décision

- **Pas de Fortify, de comptes ni de rôles.** Un code d'accès partagé et une session suffisent (`app-access`). Les tables du kit `users` et `password_reset_tokens`, la colonne `sessions.user_id`, `App\Models\User` et sa fabrique sont supprimés (ADR 0002). Les couches 2.4 (autorisation), 2.5 (espace `/admin`) et 11 (audit) ne sont pas reprises ; la couche 2.7 (sécurité des requêtes) passe dans `app-access`.
- **Pas de Mailpit** : l'application n'envoie aucun courriel. `compose.yaml` ne lance que `laravel.test` et `pgsql`.
- **Worker de file dès le départ** en production : l'import par l'IA et la recherche sur Simulator Golf Tour tournent en jobs. Sessions, cache et files restent en base, sans Redis.
- **Pas de tests navigateur** : `make check` réunit Pint, Larastan, jscpd, Pest et Vitest. La passe `browser-use` de fin d'apply reste un outil d'agent, pas une suite versionnée.
- **Larastan au niveau 8 au lieu du niveau 7 du squelette**, décidé le 2026-10-27 : le niveau 8 signale une valeur nullable utilisée là où la signature ne l'admet pas, ce que le scénario « Erreur de type PHP » de `quality-gates` exige.
- **Couche 12 remplie par le projet** : image unique et stack Dokploy, décidées dans l'ADR 0008 (`production-deployment`).
- **Versionnement manuel, sans release-please.** La version est dans `version.txt`, tenu à la main (`0.0.0` jusqu'à la première version). Chaque pull request de code ajoute ses lignes sous `## [Unreleased]` dans `CHANGELOG.md`, en anglais, au format Keep a Changelog. Le mainteneur publie une version par le skill `/release` (`.ai/skills/release/SKILL.md`) : PR de version qui renomme `## [Unreleased]` en `## [X.Y.Z] - YYYY-MM-DD` et met `X.Y.Z` dans `version.txt`, fusion, puis tag `vX.Y.Z` sur `main`. `version.txt` compte comme documentation pour `make changed-code`.
- **Route de version en 405** pour une méthode autre que `GET` ou `HEAD`, le comportement natif de Laravel, au lieu du 401 de l'application Next.js.
- **`config/` ne garde que ce que le projet choisit**, décidé le 2026-12-28 (`remove-unused-config`). Un fichier égal au défaut du cadriciel ou d'un paquet est supprimé, et Laravel fournit le reste : `ai`, `auth`, `logging`, `mail` et `services` n'ont plus de fichier. Un fichier gardé n'écrit que ce qui diffère du défaut, décidé le 2026-12-29 (`drop-default-config-blocks`) : ni pilote par défaut, ni pilote identique à celui du cadriciel. Une connexion ou un disque gardé s'écrit en entier, car Laravel le remplace sans fusionner ses clés. Deux exceptions gardent des clés égales au défaut. `config/octane.php` garde `listeners`, `warm` et `flush` : ils empêchent une session de passer d'un visiteur à l'autre (ADR 0015), et cette protection doit se lire dans le dépôt. `config/session.php` garde les siennes : `SessionCookieTest` charge ce fichier seul, sans les défauts du cadriciel, et testerait sinon une configuration tronquée. `config/app.php` et les autres clés d'`octane.php` n'ont pas été réduits : y lire une valeur égale au défaut ne dit pas que le projet l'a choisie. Avant de retirer un réglage, relever `config:show <nom>`, refaire le relevé après et expliquer chaque écart. Faire de même à chaque montée de version de Laravel, pour chaque fichier de `config/` et pour les cinq supprimés : un défaut que le projet n'écrit plus peut y changer.
- **La racine, le build, la stack et la CI suivent la règle de `config/`**, décidé le 2026-12-29 (`settle-root-and-build-trim`). Un fichier ou un réglage du gabarit sans effet, ou égal au défaut de l'outil, est retiré : `pint.json` (son seul réglage est le défaut de Pint), `public/.htaccess` (le serveur est Caddy), `.npmrc` (PNPM ignorait son seul réglage) et les crochets de `create-project` dans `composer.json` (le projet est déjà créé). Une mise à jour du squelette qui les remet se corrige de même. Restent exprès, bien qu'égaux au défaut : `OCTANE_SERVER` dans le `Dockerfile`, `SESSION_DRIVER`, `QUEUE_CONNECTION` et `CACHE_STORE` dans `docker-compose.yml`, pour qu'un défaut qui change ne change pas la production. `DB_CONNECTION` y reste parce qu'il diffère du défaut de Laravel, `sqlite`. Ailleurs, lire une valeur égale au défaut ne dit pas que le projet l'a choisie.

## Conséquences

- Aucune table, aucun paquet ni aucun workflow mort dans le dépôt.
- La suppression de `sessions.user_id` demande un gestionnaire de session `database` propre au projet (ADR 0002), à relire à chaque version majeure de Laravel.
- Sans release-please, aucune pull request de version ne s'ouvre seule : un agent qui oublie sa ligne de `CHANGELOG.md` n'est arrêté que par la revue. `tests/Feature/VersionFileTest.php` vérifie seulement le format de `version.txt` et la présence de la section de chaque version publiée.
- Le tag `vX.Y.Z` déclenche la publication de l'image `vX.Y.Z` sur GHCR, si `version.txt` vaut `X.Y.Z` (ADR 0008).
- Reprendre plus tard une couche sautée (comptes, audit) demandera son propre changement OpenSpec et une ADR qui remplace la partie concernée de celle-ci.

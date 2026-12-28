# Design : garder les polices de `make dev` après Vitest

## Context

Voir `proposal.md` pour le besoin. Les faits, relevés le 2026-12-28 :

- `resolveFontsPlugin` (`node_modules/laravel-vite-plugin/dist/index.js`, 3.2.0) écrit `public/fonts-manifest.dev.json` quand le serveur HTTP de Vite écoute, mais enregistre sa suppression par `process.on("exit")` dès `configureServer`. Vitest crée un serveur Vite sans l'ouvrir : il n'écrit rien et supprime quand même.
- Le plugin principal du même paquet sort de `configureServer` quand `process.env.VITEST` est défini. Le plugin de polices n'a cette garde ni en 3.2.0, ni en 3.2.1, ni en 3.2.2.
- `resolveFontsPlugin` rend une liste vide, donc aucun plugin, quand `fonts` est absent ou vide.
- Vitest définit `VITEST` avant de charger `vite.config.ts` : la configuration peut s'y fier.

Essai avec `make dev` lancé, puis `make test-frontend` sur un seul fichier : sans correctif, `/login` passe de cinq préchargements de police à zéro ; avec D1, il en garde cinq. Les 1378 tests frontend passent sans le plugin de polices.

## Goals / Non-Goals

**Goals :** une correction dans la configuration du projet, qui reste juste si le paquet est corrigé un jour.

**Non-Goals :** protéger le manifeste d'un autre processus que Vitest, comme un second `make dev`.

## Decisions

### D1. Aucune police dans la configuration sous Vitest

Dans `vite.config.ts`, l'option `fonts` du plugin `laravel()` vaut `[]` quand `process.env.VITEST` est défini, et les deux `local()` actuels sinon. C'est la condition du plugin principal. Aucun test n'a besoin du plugin de polices : `FontLoadingTest.php` lit le build. Un commentaire en anglais dit pourquoi la condition existe et quand la retirer.

Écarté :

- un plugin local qui neutralise `configureServer` du plugin de polices : plus de code, attaché au nom interne `laravel:fonts`, pour le même effet ;
- une cible Makefile qui réécrit le manifeste après les tests : elle recopierait le travail du paquet et laisserait la page sans polices pendant ce temps ;
- `pnpm patch` sur le paquet : un correctif à refaire à chaque mise à jour ;
- mettre à jour vers 3.2.2 : le défaut y est toujours.

### D2. Le test lit la configuration

Un test Vitest importe `vite.config.ts` et regarde les noms de ses plugins : `laravel:fonts` absent sous Vitest, présent quand `VITEST` est retiré par `vi.stubEnv`. Le second cas empêche de « corriger » en supprimant les polices partout.

Le test ne touche pas à `public/fonts-manifest.dev.json` : ce serait risquer le fichier d'un `make dev` en cours. Le comportement complet se prouve une fois, à la main, avec un vrai `make dev`.

### D3. Pas d'ADR

Une condition dans un fichier de configuration ne crée aucun motif d'architecture.

## Risks / Trade-offs

- [Le paquet renomme `laravel:fonts`] → le second cas du test rougit, il suffit de reprendre le nouveau nom.
- [Un futur test a besoin des polices sous Vitest] → il lit le build, comme `FontLoadingTest.php`.
- [La condition reste après une correction en amont] → elle est alors inutile, mais sans effet ; le commentaire dit quand la retirer.

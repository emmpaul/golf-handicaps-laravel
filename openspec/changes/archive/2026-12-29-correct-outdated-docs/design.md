# Design : corriger la documentation que le code contredit

## Context

Voir `proposal.md` pour les constats et leur preuve. La source de vérité de `migrate` est `docker-compose.yml` : `php artisan migrate --force && php artisan golf:initial-players && php artisan golf:recompute-stats && php artisan golf:queue-rating-lookups`. La dernière ligne affichée est donc « N recherches de rating mises en file. », comme le dit déjà « Déployer une version » de `docs/deployment.md`.

## Goals / Non-Goals

**Goals :** que chaque phrase corrigée dise ce que fait le code au moment de l'apply.

**Non-Goals :** reformuler les passages justes autour, ajouter un contrôle automatique de la documentation.

## Decisions

### D1. Les ADR 0008 et 0010 se corrigent sur place

La décision ne change pas : un service dédié, une fois par déploiement, qui bloque `web` et `worker` en cas d'échec. Seule la liste de ses commandes a grandi. Le statut des deux ADR et `docs/adr/README.md` restent tels quels ; aucune ADR nouvelle.

- ADR 0008, « Décision », puce de la stack : `migrate` (`php artisan migrate --force`, puis `golf:initial-players`, `golf:recompute-stats` (ADR 0010) et `golf:queue-rating-lookups` (ADR 0012), une fois par déploiement). La phrase « `web` et `worker` ne démarrent qu'après la sortie en 0 de `migrate` » couvre déjà l'échec de chacune.
- ADR 0010, « Recalcul complet à chaque déploiement » : le service `migrate` lance `php artisan golf:recompute-stats` après les migrations et les joueurs initiaux, et avant la mise en file des recherches de rating (ADR 0012).

Écarté : une note datée sous chaque ADR, qui laisserait la phrase fausse au-dessus d'elle. Le commit 60e74b4 a déjà corrigé l'ADR 0010 sur place.

### D2. La note d'essai reste à sa place, en fin de « Retour arrière »

Elle remplace la phrase périmée, avant « Retour arrière du mode worker » :

> Aucun essai du retour à l'image précédente n'a été consigné sur le serveur. Seul le retour du mode worker à l'image `v0.2.0` a été essayé, sur la stack locale le 2026-10-29 (« Retour arrière du mode worker »). Un essai fait plus tard se note ici, avec sa date et ses versions.

« Consigné » et non « fait » : le dépôt prouve seulement l'absence de trace. Le détail de l'essai local reste dans sa sous-section, sans copie.

### D3. Aucun test

Un test qui chercherait ces phrases dans les fichiers recopierait le texte sans rien prouver du code. Les preuves sont des `git grep` et la relecture face à `docker-compose.yml` et `app/`.

## Risks / Trade-offs

- [Une cinquième commande de `migrate` rendrait ces phrases fausses à nouveau] → plusieurs documents citent la liste ; le changement qui l'ajoute doit les chercher par `git grep queue-rating-lookups`.
- [Un essai a pu être fait sans être noté] → la phrase ne parle que de ce qui est consigné, et dit où l'ajouter.

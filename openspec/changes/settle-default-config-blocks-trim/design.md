# Design

## Context

Voir `proposal.md` pour le besoin. L'issue #134 cite des artefacts archivés depuis, sous `openspec/changes/archive/2026-12-29-drop-default-config-blocks/`. État vérifié le 2026-12-29, sur le commit cbdf732.

**Vite arrêté.** `drive doctor` teste seulement l'existence de `public/hot` (`drive.ts`, fonction `doctor`). `make dev` a été lancé, puis Vite arrêté de deux façons :

| État de Vite | `public/hot` | « assets compilés » | `curl -fs -o /dev/null "$(cat public/hot)/@vite/client"` |
| --- | --- | --- | --- |
| tourne | présent | ✗ | code 0 |
| arrêté normalement (`pkill`) | supprimé par le plugin Laravel | ✓ | code 3 |
| tué (`pkill -KILL`) | reste | ✗, même message | code 56 |

La commande `curl` distingue donc les trois états à elle seule. `make build` l'emploie déjà pour reconnaître un `public/hot` périmé. Après un Vite tué, `public/hot` existe avant même que le Vite relancé réponde.

**Montée de version de Laravel.** `config/database.php` n'écrit plus `migrations`, ni `config/cache.php` `prefix` : les deux valeurs viennent du cadriciel. `make image-smoke` finit par `down -v`, donc part toujours d'une base vide. En production, `web` et `worker` attendent la réussite de `migrate`. Si le défaut de `database.migrations.table` changeait, `migrate` rejouerait tout sur des tables existantes, échouerait, et l'application ne démarrerait pas, alors que la fumée serait restée verte.

## Goals / Non-Goals

**Goals :**

- Un parcours fait sans Vite n'est jamais compté comme une preuve.
- Un défaut de Laravel qui change est vu avant le déploiement.

**Non-Goals :** tester le texte de `SKILL.md` ; la preuve est la passe qui le suit.

## Decisions

### D1. Une seule commande, avant et après le parcours

Dans la section « Dev server » de `SKILL.md`, les étapes 2 et 3 deviennent :

> 2. Lancer `make dev` en arrière-plan et attendre que Vite réponde : `curl -fs -o /dev/null "$(cat public/hot)/@vite/client"` sort en code 0.
> 3. Faire le parcours, et les commandes que le scénario demande, `make dev` tournant toujours. À la fin du parcours, relancer la commande `curl` de l'étape 2. Si elle échoue, ou si `drive doctor` ne marque plus « assets compilés » ✗, Vite s'est arrêté : reprendre à l'étape 2 et refaire le parcours.

Le reste de la section ne change pas. Deux écarts avec le texte de l'issue, pour le même effet :

- L'étape 3 ne demande pas à part que `public/hot` existe : sans lui, la commande échoue déjà.
- L'étape 2 change aussi. Elle attend aujourd'hui que `public/hot` existe, ce qui est déjà vrai après un Vite tué : l'agent referait le parcours avant que Vite réponde.

Le contrôle de fin couvre aussi le point « version », dont la correction affichée, `make down, puis make up`, arrête Vite.

- *Faire interroger Vite par `drive doctor`* : son point « assets compilés » resterait en échec dans les deux cas, et l'agent devrait quand même savoir lequel est attendu. L'issue propose de corriger le mode d'emploi.

### D2. La règle de l'ADR 0005

À la fin de la puce « `config/` ne garde que ce que le projet choisit », après « expliquer chaque écart. » :

> Faire de même à chaque montée de version de Laravel, pour chaque fichier de `config/` et pour les cinq supprimés : un défaut que le projet n'écrit plus peut y changer.

« et pour les cinq supprimés » s'ajoute au texte de l'issue. `ai`, `auth`, `logging`, `mail` et `services`, nommés au début de la puce, viennent en entier des défauts : s'en tenir aux fichiers présents laisserait de côté ceux qui en dépendent le plus. `config:show` les affiche tous les cinq.

La décision de l'ADR ne change pas, donc ni son statut ni l'index. Pas de nouvelle ADR.

- *Écrire de nouveau `migrations` et `prefix` dans `config/`* : cela contredirait la règle que `drop-default-config-blocks` vient d'appliquer.
- *Un test qui compare aux défauts* : déjà écarté par ce changement, car il rougirait à chaque montée de version sans signaler de faute.

### D3. Dans l'archive, seul le risque se corrige

Dans les risques de `openspec/changes/archive/2026-12-29-drop-default-config-blocks/design.md`, la fin du premier, « Pour le reste, l'ADR demande déjà […] un démarrage cassé. », devient :

> Pour le reste, l'ADR demande le relevé `config:show` à chaque retrait et, depuis `settle-default-config-blocks-trim`, à chaque montée de version ; la pile de fumée, qui part d'une base vide, ne verrait pas une table renommée.

Le projet corrige une archive quand une de ses phrases était inexacte à sa date (`settle-dead-php-trim`, D3). C'est le cas : ce risque nomme la table des migrations, que la fumée ne peut pas voir changer.

Le reste de l'archive ne change pas, bien que l'issue le vise aussi. La décision D2 et la tâche 1.4 disent ce qui a été écrit dans l'ADR à cette date. La tâche 2.3 est cochée : y ajouter une preuve dirait faite une vérification qui ne l'a pas été. Cette preuve va dans la tâche 2.3 du présent changement.

## Risks / Trade-offs

- [Une montée de version de Laravel change un défaut que le projet n'écrit plus] → l'ADR demande le relevé `config:show` à chaque retrait et à chaque montée de version ; la pile de fumée, qui part d'une base vide, ne verrait pas une table renommée. Rien n'oblige à faire le relevé : la règle repose sur la relecture de la montée de version.
- [Vite s'arrête, puis quelqu'un le relance avant la fin du parcours : le contrôle de fin réussit] → une seule vérification tourne à la fois sur le poste, et l'agent sait s'il a relancé `make dev`.

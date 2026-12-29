# Design

## Context

Le motif et le périmètre sont dans `proposal.md`. Laravel fusionne ses propres défauts avec `config/` (`LoadConfiguration`) : au premier niveau, et un niveau plus bas pour `cache.stores`, `database.connections`, `filesystems.disks` et `queue.connections`. Une clé absente du fichier vient donc du défaut. Une connexion ou un disque présent remplace en entier celui du cadriciel, sans fusion de ses clés.

La réduction a été essayée sur 3b1024a, puis annulée. Un script a comparé toute la configuration chargée, 635 valeurs, avant et après : **aucun écart**, ni de valeur ni d'ordre, sous quatre environnements (le `.env` local, aucune variable, `docker/smoke.env`, les variables de `Dockerfile` et `docker-compose.yml`). `make lint`, `analyse`, `duplicates`, `test-backend` et `test-frontend` étaient verts.

## Goals / Non-Goals

**Goals :**

- Un bloc écrit dans l'un des quatre fichiers diffère du défaut de Laravel.
- Une session neuve peut prouver un scénario qui demande `make dev` en suivant le seul skill.

**Non-Goals :**

- Un test qui compare `config/` aux défauts : il rougirait à chaque montée de version, sans signaler de faute.
- Un test du texte de `SKILL.md` : la preuve est la passe qui le suit.

## Decisions

### D1. La règle appliquée jusqu'au bout

| Fichier | Partent | Restent, et en quoi ils diffèrent |
| --- | --- | --- |
| `cache.php` | `default`, `stores`, `prefix`, l'import `Str` | `serializable_classes`, absent du défaut |
| `queue.php` | `default`, `connections.sync`, `failed` | `connections.database` (`retry_after` 450 au lieu de 90), `heartbeat_path` |
| `database.php` | `default`, `migrations` | `connections.pgsql` (`sslmode` par variable, valeurs masquées dans les erreurs SQL) |
| `filesystems.php` | `default`, `disks.local` | `disks.photos`, absent du défaut |

`connections.database` et `connections.pgsql` gardent toutes leurs clés, même égales au défaut : retirer `table` ou `host` les ferait disparaître de la configuration chargée.

- *Garder ces blocs et ajouter une exception à l'ADR* (seconde option de l'issue) : la règle aurait autant d'exceptions que de fichiers, et un lecteur devrait encore comparer chaque bloc au cadriciel pour trouver les choix du projet.

### D2. Ce que dit l'ADR 0005

La puce « `config/` ne garde que ce que le projet choisit » reçoit trois phrases, à leur place :

- après « n'ont plus de fichier. » : « Un fichier gardé n'écrit que ce qui diffère du défaut, décidé le 2026-12-29 (`drop-default-config-blocks`) : ni pilote par défaut, ni pilote identique à celui du cadriciel. Une connexion ou un disque gardé s'écrit en entier, car Laravel le remplace sans fusionner ses clés. »
- après « une configuration tronquée. » : « `config/app.php` et les autres clés d'`octane.php` n'ont pas été réduits : y lire une valeur égale au défaut ne dit pas que le projet l'a choisie. »

La dernière phrase est nécessaire : sans elle, la règle resterait fausse pour `config/app.php` (`name`, `env`, `cipher`, `maintenance`…) et pour `https`, `watch`, `garbage`, `max_execution_time` et `state_file` d'`octane.php`. Pas de nouvelle ADR, la décision existe déjà ; l'index ne change pas.

- *Réduire aussi ces deux fichiers* : ni l'issue ni `remove-unused-config` ne le demandent.

### D3. L'ordre avec `make dev` va dans le skill

L'issue propose de corriger la tâche 5.3 de `remove-unused-config`. Cette tâche est faite et archivée : personne ne la suivra plus. La cause est dans le skill, que lira la prochaine tâche du même genre. `SKILL.md` reçoit donc, entre « Drive » et « Evidence », une section « Dev server » :

> Seulement pour un scénario qui demande `make dev` ou `public/hot`. Toute autre passe se fait sur les assets compilés.
>
> 1. Suivre « Launch » jusqu'à `drive doctor` en code 0.
> 2. Lancer `make dev` en arrière-plan et attendre que `public/hot` existe.
> 3. Faire le parcours, et les commandes que le scénario demande, `make dev` tournant toujours.
> 4. Finir par « Cleanup » : `make dev-stop` y arrête Vite et le navigateur.
>
> Entre 2 et 4, `drive doctor` marque « assets compilés » ✗ et sort en code 1. C'est attendu : ne pas lancer `make dev-stop`, qui fermerait aussi le navigateur. Tout autre ✗ se corrige avant de continuer.

La section « Doctor » y renvoie, car elle dit que chaque point en échec donne sa correction.

« Launch » et « Cleanup » ne changent pas : ils disent déjà de sauter `make data-save` et `make data-restore` quand la consigne dit que les données sont à l'abri. C'est le cas dans le pipeline, qui sauvegarde avant la première section et ne restaure qu'à la fin de l'exécution. `reports/data-backup/pending` existe donc encore après le nettoyage d'une telle session : la fin de « Cleanup », qui demande son absence, ne vaut que pour une session qui a lancé `make data-save` elle-même.

- *Faire accepter `public/hot` par `drive doctor`* : la passe ordinaire perdrait la garantie de porter sur les assets de production.

### D4. L'archive reste telle quelle

L'issue propose aussi d'aligner la liste de la proposition archivée. Cette liste dit ce que `remove-unused-config` a vraiment gardé : elle est juste à sa date, et la changer la rendrait fausse. L'exception faite pour `close-test-proof-gaps` visait une phrase déjà fausse à sa date.

## Risks / Trade-offs

- [Une montée de version de Laravel change un défaut que le projet n'écrit plus : pilote par défaut, préfixe du cache, table des migrations ou des jobs échoués] → `docker-compose.yml` et `.env.example` fixent `DB_CONNECTION`, `CACHE_STORE` et `QUEUE_CONNECTION`. Pour le reste, l'ADR demande le relevé `config:show` à chaque retrait et, depuis `settle-default-config-blocks-trim`, à chaque montée de version ; la pile de fumée, qui part d'une base vide, ne verrait pas une table renommée.
- [Un `config:show` affiche des secrets] → Les relevés vont dans un dossier de `mktemp -d`, effacé en fin de section, jamais recopiés dans un compte rendu.

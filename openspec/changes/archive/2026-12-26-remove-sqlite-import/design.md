# Design : retirer l'import SQLite de Next

## Context

Voir `proposal.md` pour le besoin. Faits vérifiés dans le dépôt le 2026-12-26 :

- Hors de `app/Domain/LegacyImport`, seuls `ImportSqliteCommand` et le test `RoundComparePageTest` utilisent ce domaine. Le test y prend `TargetTables::TABLES`, la liste de dix tables dont il compare le contenu avant et après une visite.
- Ce que le domaine emprunte au reste de l'application y a encore un autre appelant : `WebpPhoto` et `UnreadablePhoto` (`CreateImport`), `RecomputePlayerStats` (écritures des rounds et des ratings), `ImportCorrection`, `ScorecardDraft`, `LookUpCourseRating`. Des tests hors de l'import couvrent chacune de ces classes ; `WebpPhoto` l'est par `CreateImportTest`.
- Dans `tests/Pest.php`, seules `importSqlite()` et `nonEmptyTargetTables()` servent à l'import. La façade `Artisan` n'y sert qu'à la première.
- `Pdo\Sqlite` n'est employé que par `LegacyDatabase`. Le `Dockerfile` n'installe pas `pdo_sqlite`. La production, Sail et les tests tournent sur `pgsql`.
- La connexion `legacy` est déclarée à la volée : `config/database.php` ne la connaît pas.

## Goals / Non-Goals

**Goals :**

- Plus aucun chemin de l'application ne vide les tables du groupe pour un import.
- Aucun renvoi vers une commande ou une section disparue dans la documentation tenue à jour.

**Non-Goals :**

- Retoucher un test qui ne sert pas à l'import, sauf la liste de tables de `RoundComparePageTest`.

## Decisions

### D1. Tout retirer d'un coup, sans étape de dépréciation

La commande n'a qu'un utilisateur, le mainteneur, qui a confirmé qu'elle ne servira plus. Écarté : retirer seulement `--force`. Le risque partirait, mais le frein resterait, avec 1477 lignes et leurs tests.

### D2. `RoundComparePageTest` écrit sa liste de tables

`domainTablesSnapshot()` reçoit les dix noms en littéral, dans le même ordre : `players`, `player_aliases`, `rounds`, `round_holes`, `round_players`, `scores`, `player_round_stats`, `course_ratings`, `imports`, `ai_usage`.

Écarté :

- **Déplacer `TargetTables` ailleurs dans `app/`** : du code de production qui ne servirait qu'à un test.
- **Lire les tables par `Schema::getTables()`** : il faudrait tenir la liste des tables du framework à exclure, comme `sessions` et `cache`.

### D3. Aucun test de l'absence

Aucun test versionné ne vérifie que la commande n'existe plus : seul un retour volontaire de la commande le ferait rougir. Les scénarios de « Aucun import de la base Next » se prouvent par des commandes lancées pendant l'apply, dont la sortie va dans le compte rendu. Les deux règles d'architecture du domaine partent avec lui.

### D4. La section « Volume de l'application Next » de `docs/deployment.md`

Elle prend la place de « Bascule depuis Next », juste avant « Fermer toutes les sessions ». Elle part de l'étape 3 de l'ancienne procédure, avec deux écarts. L'image `node:24.22.0-trixie-slim` y remplace celle de Next, qui a pu disparaître avec ses applications. Des empreintes SHA-256 y vérifient le transfert.

1. Chercher le volume. Rien ne s'affiche : il est déjà supprimé, il n'y a rien à copier ni à supprimer.

    ```sh
    docker volume ls --format '{{.Name}}' | grep golf-data
    ```

2. Copier la base et les photos sur le serveur, puis écrire leurs empreintes.

    ```sh
    NEXT_VOLUME=<volume affiché à l'étape 1>
    COPY=/root/golf-next
    install -d -m 700 "$COPY"
    docker run --rm -i -v "$NEXT_VOLUME:/data" -v "$COPY:/out" node:24.22.0-trixie-slim node - <<'JS'
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync('/data/app.db', { readOnly: true });
    db.exec("VACUUM INTO '/out/app.db'");
    db.close();
    const copy = new DatabaseSync('/out/app.db', { readOnly: true });
    console.log('integrity_check', copy.prepare('PRAGMA integrity_check').get().integrity_check);
    JS
    docker run --rm -v "$NEXT_VOLUME:/data:ro" -v "$COPY:/out" node:24.22.0-trixie-slim cp -a /data/uploads /out/uploads
    docker run --rm -v "$NEXT_VOLUME:/data:ro" node:24.22.0-trixie-slim find /data/uploads -type f | wc -l
    find "$COPY/uploads" -type f | wc -l
    (cd "$COPY" && find app.db uploads -type f -exec sha256sum {} + > SHA256SUMS)
    ```

    Attendu : `integrity_check ok`, puis deux fois le même nombre de photos.

3. Depuis le poste, sortir la copie du serveur et la vérifier. Chaque ligne finit par `OK`. Un fichier en échec : garder le volume et refaire le transfert.

    ```sh
    scp -r <serveur>:/root/golf-next .
    (cd golf-next && sha256sum -c SHA256SUMS)
    ```

    Garder ce dossier hors du dépôt et de tout dossier partagé : il contient toutes les données du groupe.

4. Alors seulement, sur le serveur, `rm -rf "$COPY"`. Puis supprimer dans Dokploy les applications Next et leur volume, s'ils y sont encore.

`VACUUM INTO` et non une copie d'`app.db` : la base est en WAL, et ses dernières écritures peuvent n'être que dans `app.db-wal`.

Essayé en local le 2026-12-26, sur un volume Docker jetable avec une petite base en WAL et deux fichiers à la place des photos : la copie de la base, `integrity_check`, la copie des fichiers, l'écriture et la vérification des empreintes, ces deux-là lancées dans un conteneur. Pas encore essayés : la recherche du volume, le compte des photos, une empreinte en échec, `scp` et la suppression dans Dokploy. La tâche 2.2 couvre les trois premiers.

### D5. Ce que devient chaque document

| Document                  | Devenir                                                                                                                                                                                                 |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADR 0014                  | garde son texte. Statut : retirée, à la date de l'apply, par ce changement ; la condition de l'ADR est remplie ; `v0.5.0` a encore la commande. « Retirée » dans `docs/adr/README.md`                    |
| `ARCHITECTURE.md`         | perd « Import de la base Next (ADR 0014) ». « Statuts de la recherche » dit « schéma repris de Next ». « Procédures » cite le volume de Next au lieu de la bascule                                       |
| `GLOSSARY.md`             | perd l'entrée « Import SQLite »                                                                                                                                                                         |
| `docs/PORT_TO_LARAVEL.md` | perd « Commande d'import SQLite » et « Cutover ». Les décisions 11 et 12 et l'entrée 10 restent, avec « fait le 2026-10-29, commande retirée (ADR 0014) » et sans renvoi aux sections disparues          |

Pas d'ADR nouvelle : l'ADR 0014 a déjà décidé que la commande et son domaine se retirent avec l'archivage du dépôt Next. Les autres ADR citent l'import comme un fait de leur époque et ne changent pas.

### D6. La capacité `legacy-import` disparaît

Le delta retire toutes ses exigences, et la CLI n'accepte pas une spec sans exigence. `retire_capabilities: true` dans `.openspec.yaml` lui fait supprimer le fichier à l'archivage. Essayé le 2026-12-26 sur une copie jetable d'`openspec/`, avec les deux deltas de ce changement : `legacy-import` disparaît, `deployment` reçoit ses deux exigences et `validate --all --strict` passe. La CLI conseille de découper un changement de plus de dix deltas. Ce conseil ne bloque rien, et un découpage laisserait une spec à moitié retirée.

## Risks / Trade-offs

- [Une donnée de Next manque un jour dans l'application] → `v0.5.0` garde la commande, et la copie hors du serveur garde la source tant que le mainteneur la conserve. Une reprise se ferait à part, sur une base vide.
- [Un test retiré couvrait aussi du code qui reste] → les classes partagées ont des tests hors de l'import (Context). La tâche 1.4 compare la liste des tests avant et après.
- [Le volume est supprimé sans copie] → la section place la suppression en dernier, et `tasks.md` rappelle au mainteneur de la suivre avant la fusion.
- [La section ne sert plus une fois le volume supprimé] → elle est courte, et sa première étape le dit. Un changement de documentation pourra la retirer.

## Migration Plan

Aucune migration de base. Déploiement par l'image habituelle. Retour arrière : annuler les commits, ou suivre « Retour arrière » de `docs/deployment.md` vers `v0.5.0`.

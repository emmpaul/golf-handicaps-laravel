# Proposition : retirer l'import SQLite de Next

## Why

`golf:import-sqlite` a servi à quitter l'application Next (issue GitHub 81). Le déménagement est fait depuis le 2026-10-29, mais la commande est toujours dans le code et dans l'image publiée. Elle coûte deux choses :

- **Un risque.** Avec `--force`, et après une confirmation dans un terminal, elle vide les tables qui contiennent aujourd'hui les vraies données du groupe.
- **Un frein.** Toute table, contrainte ou règle d'index qui change doit rester compatible avec un import qui ne servira plus.

L'ADR 0014 garde la commande jusqu'à l'archivage du dépôt Next. Le mainteneur a confirmé les trois conditions du retrait : le dépôt Next est archivé ou supprimé, sa base et ses photos sont supprimées ou copiées ailleurs, et aucun nouvel import n'est prévu. Il demande une précaution : si le volume `golf-data` existe encore, garder d'abord une copie de la base et des photos hors du serveur.

## What Changes

- **BREAKING** (opérateur seulement) : la commande `golf:import-sqlite` n'existe plus, ni le code, les tests et les fixtures qui ne servaient qu'à elle.
- La procédure « Bascule depuis Next » quitte `docs/deployment.md`. Une courte section la remplace : garder une copie de la base et des photos de Next hors du serveur, puis supprimer le volume `golf-data` s'il existe encore.
- L'ADR 0014 reste, avec un statut qui dit que la commande est retirée et où la retrouver.

Avant la fusion, le mainteneur suit cette section. L'apply n'agit pas sur le serveur.

Non-objectifs :

- changer les données déjà importées, les pages ou le calcul de l'index ;
- retirer ce qui sert aussi aux cartes, comme la conversion des photos en WebP ;
- retirer SQLite de l'image de production : le `Dockerfile` ne l'installe pas, il vient de l'image de base ;
- réécrire l'historique : migrations, changements archivés, `docs/archive/` et versions passées du `CHANGELOG.md`.

## Capabilities

### New Capabilities

Aucune.

### Modified Capabilities

- `legacy-import` : ses 19 exigences sont retirées, et la capacité avec elles. `.openspec.yaml` porte donc `retire_capabilities: true`.
- `deployment` : l'exigence « Bascule depuis l'application Next documentée » est retirée. Deux exigences arrivent : « Aucun import de la base Next » et « Données de Next gardées avant la suppression du volume ».

## Impact

- Code : `app/Domain/LegacyImport` et `ImportSqliteCommand`, 1477 lignes. Aucun autre code de l'application ne les utilise.
- Tests : `tests/Feature/LegacyImport`, `tests/Unit/LegacyImport`, `tests/Support/LegacySqlite`, `tests/fixtures/legacy-sqlite`, deux fonctions de `tests/Pest.php` et deux règles d'architecture. `RoundComparePageTest` prenait sa liste de tables dans ce domaine : il reçoit la sienne.
- Documentation : `docs/deployment.md`, `docs/PORT_TO_LARAVEL.md`, `ARCHITECTURE.md`, `GLOSSARY.md`, ADR 0014 et `CHANGELOG.md`.
- Aucune route, aucune migration, aucune dépendance.
- Accès et confidentialité : la session du code d'accès ne change pas. La copie de Next contient les données et les photos du groupe : la procédure la garde hors du dépôt et de tout dossier partagé, et efface celle du serveur.
- Dépendances : `sqlite-import-command` et `parallel-run-cutover` sont archivés. Changements ouverts : `virtual-match`, `isolate-demo-round-draws` et `lost-writes-and-hidden-menu` n'ont plus de tâche ouverte, et aucun ne modifie `legacy-import` ni `deployment`.
- Retour arrière : annuler les commits. Le tag et l'image `v0.5.0` ont aussi la commande.

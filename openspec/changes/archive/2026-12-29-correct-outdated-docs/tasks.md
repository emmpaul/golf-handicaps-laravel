# Tasks

Documentation seule : aucun test nouveau (design D3), aucune ligne dans `CHANGELOG.md`, aucune passe navigateur puisqu'aucune page ne change. Les numéros de ligne valent pour le commit 8077f58. Après un échec de `make check`, lire `reports/check/<étape>.log`.

## 1. Lectures de l'accueil et commandes de `migrate`

- [x] 1.1 `ARCHITECTURE.md:25` (BUG-8) : ajouter `LatestRound` à la liste des Queries de `app/Domain/Rounds`. Preuve : la liste nomme les six classes que montre `ls app/Domain/Rounds/Queries`.
- [x] 1.2 `ARCHITECTURE.md:68` (BUG-7 et BUG-8) : ne rien changer, confirmer la correction de 60e74b4. Preuves : `git grep -nF "RoundList::get(1)" -- ARCHITECTURE.md` et `git grep -nF "et rend le plus récent" -- ARCHITECTURE.md` ne renvoient rien.
- [x] 1.3 ADR 0008, ligne 30, et ADR 0010, ligne 27 (BUG-26) : corriger selon design D1. Preuves : l'ADR 0008 cite les quatre commandes dans l'ordre de `docker-compose.yml` ; `git grep -n "finit par .php artisan" -- docs/adr` ne renvoie rien ; `docs/adr/README.md` n'est pas dans le diff.
- [x] 1.4 `docs/PORT_TO_LARAVEL.md:107` (BUG-26) : la ligne `migrate` de la topologie cite les quatre commandes dans l'ordre. Preuve : `git grep -n "queue-rating-lookups" -- docs/PORT_TO_LARAVEL.md` renvoie cette ligne, et le reste du bloc est inchangé.
- [x] 1.5 `docs/deployment.md:383`, « Restauration », étape 6 (BUG-26) : la sortie affiche « N joueurs recalculés. », puis finit par « N recherches de rating mises en file. ». Preuve : la phrase s'accorde avec l'étape 5 de « Déployer une version », et `git grep -n "finit par « N joueurs" -- docs` ne renvoie rien.
- [x] 1.6 `make check` au vert. Commiter sous `docs: list the four commands of the migrate service`. Preuve : `git status` est vide.

## 2. Essai du retour arrière et vérification

- [x] 2.1 `docs/deployment.md:410`, fin de « Retour arrière » (BUG-27) : remplacer la phrase par la note de design D2. Preuves : `git grep -nF "v0.1.1" -- docs/deployment.md` ne renvoie rien ; la note dit la même image, le même lieu et la même date que « Retour arrière du mode worker ».
- [x] 2.2 Relire le delta `deployment` et nommer dans le compte rendu la phrase qui répond au scénario « Aucun essai consigné sur le serveur » et celle qui dit où noter un « Essai fait plus tard sur le serveur ». « Retour sans migration » n'est pas essayé ici : il demande le serveur, donc le mainteneur. Y donner aussi le sort de BUG-7, BUG-8, BUG-26 et BUG-27.
- [x] 2.3 Vérifier que tout est de la documentation : `git diff --name-only <parent du commit de la proposition>` ne montre que `ARCHITECTURE.md` et des fichiers sous `docs/` et `openspec/`. Preuve : la liste, citée dans le compte rendu, sans `CHANGELOG.md`.
- [x] 2.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: say which rollbacks were tried`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : le delta rejoint la spec `deployment`.
- Le mainteneur peut essayer le retour sur le serveur quand il veut, et le noter en fin de « Retour arrière ».

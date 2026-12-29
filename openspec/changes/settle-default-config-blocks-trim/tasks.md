# Tasks

Aucun code de l'application ne change et aucun test ne s'ajoute : la preuve du mode d'emploi est la passe qui le suit. Les textes à écrire sont dans design D1, D2 et D3, à recopier tels quels. Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, `### Changed`. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Règle des montées de version

- [ ] 1.1 `docs/adr/0005-ecarts-au-squelette.md` : ajouter la phrase de design D2 à la fin de la puce sur `config/`. Preuve : `git diff --word-diff -- docs/adr` ne montre que cette phrase, juste après « expliquer chaque écart. »
- [ ] 1.2 Design archivé de `drop-default-config-blocks`, « Risks / Trade-offs » : y mettre le texte de design D3. Preuve : `git diff --stat -- openspec/changes/archive` montre un seul fichier et une seule ligne changée.
- [ ] 1.3 `CHANGELOG.md`, après la ligne « ADR 0018 » : « ADR 0005: the loaded configuration is compared before and after every Laravel upgrade too, since a default the project no longer writes may change. » Preuve : la ligne est dans le diff.
- [ ] 1.4 `make format`, puis `make check` au vert. Commiter sous `docs(adr): compare the loaded configuration at every laravel upgrade`. Preuve : `git status` est vide.

## 2. Vite vérifié à la fin du parcours

- [ ] 2.1 `.ai/skills/verify-golf-handicaps/SKILL.md`, section « Dev server » : remplacer les étapes 2 et 3 par celles de design D1. Preuve : le diff du fichier ne montre que ces deux étapes.
- [ ] 2.2 `CHANGELOG.md`, après la ligne « a section says how to check a scenario that needs `make dev` » : « `verify-golf-handicaps`: a pass that needs `make dev` ends by checking that Vite still answers; if it stopped, the pass is done again. » Preuve : la ligne est dans le diff.
- [ ] 2.3 `make check` au vert, puis suivre le skill du lancement au nettoyage, section « Dev server » comprise. Le parcours est court : `drive login`, l'accueil, `/rounds`. « La commande `curl` » est celle de l'étape 2 du skill. Dans l'ordre, `make dev` lancé :
    1. Faire le parcours, puis `drive doctor` : « assets compilés » est le seul ✗.
    2. `make browser-stop`, puis `drive doctor` : « navigateur » est aussi ✗ et indique `make browser`. Lancer `make browser`, puis `drive doctor` : « assets compilés » redevient le seul ✗, `public/hot` existe toujours et la commande `curl` sort en code 0.
    3. Tuer Vite : `vendor/bin/sail exec laravel.test pkill -KILL -f 'node_modules/.*(vp|vite\.js) dev'`. `public/hot` existe toujours, `drive doctor` affiche le même ✗, et la commande `curl` échoue. Suivre l'étape 3 du skill : relancer `make dev`, attendre que Vite réponde, refaire le parcours, puis la commande `curl` sort en code 0.
    4. Arrêter Vite normalement : la même commande `pkill`, sans `-KILL`. `public/hot` n'existe plus, `drive doctor` sort en code 0 et la commande `curl` échoue. Suivre de nouveau l'étape 3 du skill, jusqu'à la commande `curl` en code 0.
    5. Nettoyer : `public/hot` n'existe plus et `drive doctor` dit « Aucun navigateur n'écoute ».

  Preuves : pour chaque étape, les points ✗ de `drive doctor` et le code de sortie de chaque commande, écrits dans le compte rendu ; une capture de `/rounds` par parcours dans `reports/captures/settle-default-config-blocks-trim/`, relue ; la console de chaque page. Aucune page ne change : la carte du skill reste telle quelle. Si un texte du skill ne décrit pas ce qui est vu, s'arrêter et poser la question.
- [ ] 2.4 Relire les cinq scénarios du delta `browser-verification` et nommer la preuve de chacun, tirée de 2.3. Preuve : la liste est dans le compte rendu, sans scénario « non vérifié ».
- [ ] 2.5 `make format`, `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: check that vite still answers at the end of a browser pass`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : le delta rejoint la spec `browser-verification`.
- La pull request ferme l'issue #134.

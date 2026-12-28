# Tasks

## 1. Polices hors de Vitest (design D1, D2)

- [ ] 1.1 RED : écrire `resources/js/tests/dev-fonts.test.ts`, en environnement `node` (`// @vitest-environment node`). Deux cas, sur les noms des plugins de `vite.config.ts`, importé après `vi.resetModules()` : sous Vitest, `laravel` présent et `laravel:fonts` absent ; `VITEST` retiré par `vi.stubEnv('VITEST', undefined)`, `laravel:fonts` présent. `vi.unstubAllEnvs()` dans un `afterEach`. Importer la configuration sous la forme exacte de D2 : chemin dans `const CONFIG: string`, `import(/* @vite-ignore */ CONFIG)`, type écrit sur place, jamais d'import littéral ni de type venu de `vite-plus` (`vite-plus/test` reste permis, comme dans les autres tests) ; un commentaire en anglais dit pourquoi. Nommer les mutations en commentaire : la condition retirée ; `fonts` vide partout. Preuve : `make test-frontend FILES=resources/js/tests/dev-fonts.test.ts` échoue sur le premier cas seul, et `make lint` est au vert.
- [ ] 1.2 GREEN : dans `vite.config.ts`, `fonts` vaut `[]` quand `process.env.VITEST` est défini, avec le commentaire de D1. Preuve : la même commande passe et `make lint` est au vert, sans toucher à `tsconfig.json` ni à un autre test ; avec `fonts: []` partout, le second cas échoue.
- [ ] 1.3 Documenter : dans `DESIGN.md`, « Polices », une phrase dit que Vitest tourne sans ces polices, et pourquoi ; dans `CHANGELOG.md`, une ligne en anglais sous `### Fixed` de `## [Unreleased]`. Preuve : relecture du diff.
- [ ] 1.4 Prouver les trois scénarios du delta avec un vrai serveur. `make dev` en arrière-plan, attendre `public/fonts-manifest.dev.json`, puis compter les préchargements de `http://localhost/login` (`curl -s … | grep -o 'as="font"' | wc -l`) : 5 avant les tests ; 5 après `make test-frontend` ; 5 après une exécution rendue rouge par un test jetable, retiré ensuite. Puis `make dev-stop` et `make build` : 5, tous sous `/build/`. Preuve : les quatre comptes, et `git status` sans le test jetable.
- [ ] 1.5 `make format`, `make check` et `make openspec ARGS="validate --all --strict"` au vert.
- [ ] 1.6 Passe navigateur réduite avec le skill `verify-golf-handicaps`, sur les assets compilés : ouvrir l'accueil. Preuve : une capture où les textes sont en Geist et les chiffres en Geist Mono, et la console sans erreur. Aucune page ne change : la carte `features/` reste telle quelle.

## Workflow follow-up

- Le mainteneur peut proposer la garde `VITEST` pour le plugin de polices dans une pull request sur `laravel/vite-plugin`, dont les issues sont désactivées. Une fois une version corrigée installée, la condition de `vite.config.ts` peut être retirée.
- Archiver le changement.

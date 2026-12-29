# Tasks

Aucun code de l'application ne change et aucun test ne s'ajoute (design D1). Les textes à écrire sont dans design D2 et D4. Les lignes de `CHANGELOG.md` vont sous `## [Unreleased]`, `### Changed`, en anglais. Après un `make check` rouge, lire `reports/check/<étape>.log` et corriger sans affaiblir de règle.

## 1. Textes sur la visite sous jsdom

- [x] 1.1 `docs/adr/0018-une-ecriture-inertia-a-la-fois.md`, « Conséquences » : remplacer la phrase sur jsdom par le texte de design D2, recopié tel quel. Preuves : `git grep -nF "jsdom n'exécute pas" -- docs` ne renvoie rien ; `git grep -nF "login-visit.test.tsx" -- docs/adr` renvoie une ligne.
- [x] 1.2 Corriger les dix commentaires du tableau de design D2, et recouper à la main les lignes touchées. Preuves : `git grep -nE "cannot run a( visit|$)" -- resources/js` ne renvoie rien ; `git diff --stat -- resources/js` montre dix fichiers ; `git diff -U0 -- resources/js` ne montre que des lignes de commentaire (`//`).
- [x] 1.3 `CHANGELOG.md` : une ligne dit que l'ADR 0018 et les commentaires des tests React n'affirment plus qu'une vraie visite Inertia est impossible sous jsdom, et renvoient à `login-visit.test.tsx`. Preuve : la ligne est dans le diff, sous `### Changed`.
- [x] 1.4 `make format`, puis `make check` au vert. Commiter sous `docs: say where a real inertia visit runs under jsdom`. Preuve : `git status` est vide.

## 2. Carte du skill et passe navigateur

- [ ] 2.1 Carte `.ai/skills/verify-golf-handicaps/features/` : écrire dans `handicaps.md` et `access.md` les textes de design D4. `CHANGELOG.md` : une ligne dit que l'étape de l'index demande un round qui le change, et que la carte décrit un premier code coupé par le réseau. Preuve : les trois fichiers sont dans le diff, et eux seuls.
- [ ] 2.2 `make check` au vert, puis passe navigateur avec le skill `verify-golf-handicaps`, du lancement au nettoyage, `make data-save` d'abord, à 390 px, sur le jeu de démonstration. Suivre à la lettre les deux étapes modifiées, avec le script `playwright-core` jetable sous `reports/` que décrit `access.md`. À voir :
    - `/login`, un code faux envoyé en premier, retenu, puis coupé : pendant l'attente, « Connexion… » et « Entrer » désactivé ; après la coupure, ni « Connexion… » ni message, ni `aria-invalid` ni `aria-describedby` sur le champ, et « Entrer » actif ;
    - `/handicaps`, un joueur neuf avec un round, puis un second au score différent : l'index lu après avoir retouché son onglet diffère de l'index lu avant, puis, l'onglet de Manu touché, aucune image ne montre l'index d'avant la relecture.

  Preuves : captures dans `reports/captures/settle-login-wait-and-visit-notes/`, relues ; les deux index du joueur neuf, écrits dans le compte rendu ; la console de chaque étape, où `net::ERR_INTERNET_DISCONNECTED` est attendue pour l'envoi coupé. Si un texte de la carte ne décrit pas ce qui est vu, le corriger avant 2.4.
- [ ] 2.3 Relire les six scénarios du delta `loading-feedback` et nommer la preuve de chacun : la passe de 2.2 pour « Premier envoi sans réponse », `login-visit.test.tsx` pour « Envoi sans réponse après un refus », `login.test.tsx` pour les quatre autres. Preuve : la liste est dans le compte rendu, et `make test-frontend FILES="resources/js/tests/pages/login.test.tsx resources/js/tests/pages/login-visit.test.tsx"` passe.
- [ ] 2.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: make the index check of the browser pass change the index`. Preuve : `git status` est vide.

## Workflow follow-up

- Archiver le changement : le delta rejoint la spec `loading-feedback`.
- La pull request ferme l'issue #131.

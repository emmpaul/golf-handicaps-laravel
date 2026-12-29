# Tasks

Documentation seule : aucun test nouveau ni passe navigateur (design D4), aucune ligne dans `CHANGELOG.md`. Les numéros de ligne valent pour le commit d36df36. Après un échec de `make check`, lire `reports/check/<étape>.log`.

## 1. Note d'essai du retour arrière

- [ ] 1.1 `docs/deployment.md:410`, fin de « Retour arrière » : remplacer le paragraphe par la note de design D1, recopiée telle quelle. Preuves : `git grep -nF "avec sa date et ses versions" -- docs` ne renvoie rien ; `git grep -nF "avec sa date, ses versions, son lieu et son résultat" -- docs/deployment.md` renvoie une ligne ; `git diff --stat -- docs` montre une ligne remplacée dans ce seul fichier.
- [ ] 1.2 `openspec/changes/archive/2026-12-29-correct-outdated-docs/proposal.md:41` : corriger le résumé de l'exigence selon design D3. Preuve : `git diff --stat -- openspec/changes/archive` montre une ligne remplacée dans ce seul fichier.
- [ ] 1.3 Relire la note face au delta `deployment` et nommer dans le compte rendu la phrase qui répond à chacun des scénarios « Aucun essai consigné sur le serveur », « Essai fait plus tard sur le serveur », « Essai en échec sur le serveur » et « Essai fait plus tard sur la stack locale ». « Retour sans migration », inchangé, n'est pas essayé ici : il demande le serveur, donc le mainteneur. Preuve : les quatre phrases citées, et le résultat de l'essai du 2026-10-29 d'accord avec « Retour arrière du mode worker ».
- [ ] 1.4 `make openspec ARGS="validate --all --strict"` et `make check` au vert. Commiter sous `docs: ask for the place and result of each rollback trial`. Preuves : `git status` est vide ; `git diff --name-only d36df36` ne montre que `docs/deployment.md`, la proposition archivée et ce changement.

## Workflow follow-up

- Archiver le changement : le delta rejoint la spec `deployment`.
- La pull request ferme l'issue #129.
- Le mainteneur peut essayer le retour sur le serveur quand il veut, et le noter selon la note.

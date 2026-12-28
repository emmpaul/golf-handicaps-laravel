# Tasks

Ce changement s'applique à la main, pas par `make pipeline` (voir les non-objectifs). Chaque section finit par `make check` au vert et ses lignes de `CHANGELOG.md`.

## 1. Décisions sans mainteneur (design D5)

- [ ] 1.1 RED puis GREEN, `reports.test.ts` et `reports.ts` : `blocked` exige `recommended`, un texte ou `null` ; un rapport sans ce champ est refusé. Mutation nommée : le champ rendu facultatif.
- [ ] 1.2 RED puis GREEN, `state.test.ts` et `state.ts` : `issue`, `decisions`, `pullRequest` et `followUp` s'écrivent et se relisent ; un état sans `decisions` se relit avec une liste vide. Mutation nommée : la valeur par défaut retirée.
- [ ] 1.3 RED puis GREEN, `pipeline.test.ts` et `pipeline.ts`, sous la factory : deux questions d'intake donnent les deux réponses recommandées sans appel à `ask`, même sans terminal ; une section bloquée repart avec la décision et le travail partiel ; une réparation bloquée aussi ; `recommended: null` arrête ; la quatrième question d'une étape arrête. À la main : l'arrêt affiche la question et la recommandation. Mutation nommée : la limite de décisions retirée.
- [ ] 1.4 Ajouter `DECISIONS` aux étapes `revise`, `apply`, `repair`, `fix`, `archive`, `conformity` et `review` de `config.ts` et à leurs prompts, et la règle de `recommended` aux six prompts d'écriture. `prompts.test.ts` passe, et les exemples `blocked` des prompts valident contre le schéma de 1.1.

## 2. Départ par une issue (design D8)

- [ ] 2.1 Sortir `execute` et `read` de `host.ts` vers `command.ts`, sans changer de comportement : les tests existants passent.
- [ ] 2.2 RED puis GREEN, `parseRequest` : `ISSUE=88` seul est accepté ; avec `IDEA`, `CHANGE` ou `TYPE`, ou pour `0`, `-1` et `abc`, il est refusé. Mutation nommée : `ISSUE` et `CHANGE` acceptés ensemble.
- [ ] 2.3 RED puis GREEN, `pipeline.ts` : le titre et le corps arrivent tels quels à l'intake ; une issue fermée, inconnue, d'un autre auteur ou déjà commencée est refusée sans session ni branche ; `state.issue` vaut 88. Mutation nommée : l'auteur non vérifié.
- [ ] 2.4 Écrire la lecture d'une issue dans `github.ts`, puis passer `ISSUE` dans la cible `pipeline` (`unexport` et `$(value …)` comme `IDEA`), qui retire `PIPELINE_UNATTENDED`. Vérifier avec de vraies issues, en lecture seule : le texte de #97, qui contient `` !` ``, et celui de #94 (56 Ko) arrivent entiers dans le journal d'une session d'intake.

## 3. Revue et pull request (design D6, D7)

- [ ] 3.1 RED puis GREEN, `review-plan.test.ts` et `review-plan.ts` : un `medium` de catégorie `bug` ou `security` bloque ; un `medium` de catégorie `test` et un `low` de catégorie `bug` ne bloquent pas ; une catégorie hors liste est refusée. Mettre à jour `review.md` et le test « ne corrige pas un problème moyen », dont l'exemple devient un test faible. Mutation nommée : tout `medium` bloquant.
- [ ] 3.2 RED puis GREEN, `pipeline.ts` : le texte publié finit par « Décisions prises sans toi » et `Closes #88` ; sans issue ni décision, il est celui de la session ; `state.pullRequest` garde l'adresse. Mutation nommée : `Closes` écrit seulement si la session l'a mis.

## 4. Boucle (design D1 à D4, D7)

- [ ] 4.1 RED puis GREEN, `factory.test.ts` et `factory.ts`, choix et reprise : #95, #89 et #90 sortent dans l'ordre 89, 90, 95 ; un autre auteur est ignoré avec un message ; une issue étiquetée en route est prise ; file vide en code 0 ; un test par ligne du tableau de D2. Mutation nommée : le tri par texte, qui met #100 avant #89.
- [ ] 4.2 RED puis GREEN, attente et fusion : un test par ligne du tableau de D4, dont l'absence de contrôle qui attend et la limite de 60 minutes, avec une fausse horloge. Mutation nommée : `UNSTABLE` accepté comme `CLEAN`.
- [ ] 4.3 RED puis GREEN, suivi : deux points mineurs donnent une issue sans étiquette avant la fusion ; aucun point, aucune issue ; une reprise n'en crée pas une seconde ; les `impacts` n'y sont pas. Mutation nommée : `followUp` gardé après la fusion au lieu d'avant.
- [ ] 4.4 RED puis GREEN, arrêts : après un pipeline en échec, l'issue suivante n'est pas commencée, le message nomme l'issue, la raison et la suite, et un avis part ; un avis qui échoue ne change pas le code de sortie ; Ctrl+C pendant l'attente sort sans fusionner. Mutation nommée : la boucle qui continue après un échec.

## 5. Commande (design D1, D3, D9)

- [ ] 5.1 RED puis GREEN, `state.test.ts` : le verrou tenu par `factory-main.ts` vivant est respecté ; celui d'un PID repris par un autre programme ne l'est pas. Mutation nommée : la recherche de `main.ts` seul.
- [ ] 5.2 Compléter `github.ts` (liste, vue, fusion avec `--rebase --match-head-commit`, création et fermeture d'issue) et écrire `factory-main.ts` (verrou, départ détaché sous le verrou du pipeline, enfant, signaux, `notify-send`). `architecture.test.ts` passe. Vérifier que `--admin`, `--auto` et `--force` n'y figurent pas.
- [ ] 5.3 Ajouter la cible `factory` au Makefile, avec sa description et le contrôle de version de Node partagé avec `pipeline`, et à `MakefileHelpTest.php`, d'abord rouge.
- [ ] 5.4 Vérifier sur le poste, sans aucune issue étiquetée : `make factory` dit que la file est vide et sort en 0 ; une seconde factory est refusée ; un arbre modifié est refusé avec le nom du fichier.

## 6. Règles et décisions (design D10)

- [ ] 6.1 Écrire l'ADR 0021 et sa ligne dans `docs/adr/README.md`, et noter « Remplacée en partie par 0021 » dans l'ADR 0017 et l'index.
- [ ] 6.2 Mettre à jour `.ai/guidelines/golf-handicaps.md` et la section « Outillage » d'`ARCHITECTURE.md`, puis régénérer `AGENTS.md`. `make test-backend FILES=tests/Feature/AgentGuidelinesTest.php` passe.

## 7. Vérification

- [ ] 7.1 `make format`, puis `make check` et `make openspec ARGS="validate --all --strict"` au vert. Aucune page ne change : la passe navigateur ne s'applique pas.
- [ ] 7.2 Relire chaque scénario des deux deltas et noter, dans la pull request, le test ou l'essai qui le prouve, et ceux que seul le premier essai réel prouvera.

## Workflow follow-up

- Après la fusion, le mainteneur crée l'étiquette : `gh label create factory --description "Traitée et fusionnée par make factory"`.
- Premier essai réel, avec une seule petite issue étiquetée : une pull request fusionnée après la CI, l'issue fermée, l'issue de suivi créée au besoin, les données locales revenues.
- Archiver `issue-factory` après cet essai, dans une pull request séparée.

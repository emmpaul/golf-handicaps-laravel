# 0021. Factory d'issues et fusion automatique

## Statut

Acceptée, 2026-12-28 (changement OpenSpec `issue-factory`). Remplace en partie l'ADR 0017, qui compte sur la relecture du mainteneur avant chaque fusion.

## Contexte

Le pipeline de l'ADR 0017 mène un changement jusqu'à sa pull request. Le mainteneur devait encore répondre à ses questions, attendre la CI, fusionner, fermer l'issue et lancer la suivante. L'audit suivi par l'issue #85 en laisse une douzaine.

Trois faits cadrent la décision :

- La protection de `main` exige la CI et une branche à jour, sans approbation, et n'admet que la fusion par rebase.
- La revue laissait passer un bogue `medium` en « point mineur » : la pull request #101 a été fusionnée avec une régression ainsi classée.
- Le dépôt est public, et une session a les droits du mainteneur sur son poste.

## Alternatives

- **Une session d'agent qui orchestre** : son contexte se remplit, et ses décisions ne se testent pas.
- **Une tâche planifiée, `/loop` ou un service systemd** : une session ne lance jamais le pipeline, et la factory occupe le checkout ; elle doit se voir et s'arrêter.
- **La boucle dans le processus du pipeline** : après une issue qui touche `.sandcastle/`, l'ancien code en mémoire lirait les nouveaux prompts.
- **L'auto-merge de GitHub** : il n'exige pas que le dernier commit soit celui que la revue a lu.
- **Bloquer tout problème `medium`** : un test faible userait les trois rondes et finirait en brouillon.
- **Continuer après un échec** : la suite de la file peut dépendre de l'issue arrêtée.

## Décision

- **`make factory`** traite les issues ouvertes étiquetées `factory` dont l'auteur est le compte `gh` connecté, par numéro, une à la fois. La boucle est du code testé avec de faux ports (`.sandcastle/factory.ts`) ; chaque issue a son processus de pipeline, parti d'`origin/main` à jour.
- **Elle fusionne sans relecture humaine** quand la pull request n'est pas un brouillon, que GitHub la dit `CLEAN` et que son dernier commit est celui du pipeline. La fusion est un rebase avec `--match-head-commit`, sans contourner la protection de `main`. Tout autre constat arrête la file, avec un avis de bureau.
- **L'étiquette `factory` vaut accord du mainteneur** pour ce que l'issue propose, dépendances comprises. Les commentaires et les issues d'un autre auteur n'entrent dans aucune session.
- **Une session bloquée donne sa recommandation**, ou `null` quand seul le mainteneur peut répondre. Le script de la factory l'applique, trois fois au plus par étape, et la pull request liste ces décisions. Lancé à la main, le pipeline s'arrête sur la question.
- **Un bogue ou une faille `medium` bloque**, dans les deux modes.
- **Les points mineurs partent dans une issue de suivi**, sans l'étiquette, juste avant la fusion.

## Conséquences

- `/release` devient le premier moment où un humain relit. Un bogue que ni la CI ni la revue ne voient arrive dans `main` ; une fusion s'annule par un `git revert` dans une pull request.
- Une décision prise pendant l'apply est dans la pull request, pas dans les specs : le plan approuvé reste figé.
- Un seul échec arrête la file. `make factory` reprend où elle en était, d'après GitHub et les `state.json` du pipeline.
- Le checkout est occupé pendant toute la file, attente de la CI comprise. Pour travailler à côté : un worktree.
- Une issue qui change les arguments d'un prompt se fait à la main : les prompts se relisent sur le disque à chaque session, le code non.
- Plusieurs sessions Opus par issue, sans plafond de coût.

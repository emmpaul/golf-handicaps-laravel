# Design

## Context

Voir `proposal.md` pour le besoin. L'issue #131 cite des artefacts archivés depuis. État vérifié le 2026-12-29, sur le commit cde2696 :

- **Connexion.** `openspec/specs/loading-feedback/spec.md:36` porte l'exigence fautive, et le scénario « Envoi sans réponse après un refus » la contredit. Dans `login.tsx`, `disabled={processing}` suit l'état du `<Form>` d'Inertia, qui redevient faux à la fin de la visite, quelle qu'elle soit.
- **Premier envoi coupé.** Un test jetable, copié de `login-visit.test.tsx`, a coupé le premier envoi : « Connexion… » disparaît, aucune alerte ne s'affiche, le champ n'a ni `aria-invalid` ni `aria-describedby`, et « Entrer » est actif.
- **Autres attentes.** Les pages Joueurs, Parcours et Importer et l'éditeur de round ont chacun une exigence qui dit déjà « Cette attente finit à la réponse, ou quand l'envoi échoue. » La connexion est la seule à ne pas l'avoir.
- **Visite sous jsdom.** `login-visit.test.tsx` joue une vraie visite par `createInertiaApp` et `http.setClient`. « jsdom cannot run a visit » figure dans dix fichiers sous `resources/js/`.
- **Index retouché.** Avec 1 ou 2 rounds, l'index est la moyenne des différentiels. Un second round identique au premier laisse donc l'index inchangé.

## Goals / Non-Goals

**Goals :** qu'aucune phrase du dépôt ne contredise le code ou un fichier voisin, et que l'étape « Index retouché » échoue si `useSwap` perd sa correction.

**Non-Goals :** ajouter un test ou changer une attente existante.

## Decisions

### D1. Un scénario de plus, sans test de plus

Le texte de l'exigence est celui que propose l'issue. Le premier envoi coupé reçoit en plus son scénario : un cas couvert par l'exigence seule n'aurait aucune preuve à montrer.

La passe navigateur le prouve, et `access.md` garde l'étape. Un second test dans `login-visit.test.tsx` rougirait pour les mêmes fautes que celui qui existe, par exemple « Entrer » réactivé seulement à une réponse : le projet vient de retirer les tests de ce genre.

### D2. Les textes sur jsdom

Dans l'ADR 0018, dernière phrase de la deuxième conséquence, « jsdom n'exécute pas de vraie visite : […] avec la bibliothèque. » devient le texte de l'issue :

> Les tests des écrans simulent les verbes du routeur. Une vraie visite se joue sous jsdom avec `createInertiaApp` et un client HTTP simulé, comme dans `resources/js/tests/pages/login-visit.test.tsx` ; pour les écritures de ce module, la passe navigateur, réseau coupé, reste la seule confrontation avec la bibliothèque.

La décision de l'ADR ne change pas, donc son statut non plus.

Commentaires, sous `resources/js/` :

| Fichier | Avant | Après |
| --- | --- | --- |
| `tests/pages/login.test.tsx` | « is forced, since jsdom cannot run a visit. » | « is forced; the real visit is played in `login-visit.test.tsx`. » |
| `tests/writes.ts` | « jsdom cannot run a visit: the router's verbs are stubbed, […] (design D4). » | « The router's verbs are stubbed, […] (design D4). A real visit can run under jsdom with a simulated HTTP client: see `pages/login-visit.test.tsx`. » |
| `tests/pages/import-show.test.tsx` | « are stubbed (jsdom cannot run a visit nor reach the server). » | « are stubbed. » |
| `tests/pages/courses.test.tsx`, `tests/pages/import-index.test.tsx`, `tests/pages/players.test.tsx`, `tests/pages/rounds-editor-pages.test.tsx`, `components/round-editor/round-editor.test.tsx`, `components/rounds/delete-round.test.tsx`, `components/rounds/virtual-match-picks.test.tsx` | « stubbed (jsdom cannot run a visit) » | « stubbed » |

Écarté : corriger seulement les deux textes cités par l'issue. `writes.ts` est le premier fichier que lit l'auteur d'un test d'écriture ; il lui dirait encore que cette voie n'existe pas.

### D3. Les tâches archivées restent telles quelles

Le projet corrige une archive quand une de ses phrases était inexacte à sa date (`settle-dead-php-trim`, D3). Ce n'est pas le cas des deux tâches que vise l'issue, dans `openspec/changes/archive/2026-12-29-settle-tabs-login-and-bar-scale/tasks.md` :

- **3.1, hauteur des barres** : la consigne était floue, mais la mesure a été faite. La description de la pull request #130 dit que le navigateur montre les deux planchers. Retirer ces mots effacerait une vérification réelle.
- **2.3, section du journal** : la ligne « Tests: » est déjà sous `### Fixed` de `CHANGELOG.md`, là où l'issue la veut.

Le delta archivé de `loading-feedback` reste aussi tel qu'il a été appliqué. C'est la spec principale qui se corrige, par le delta de ce changement.

### D4. Les textes de la carte

`handicaps.md`, « Index retouché, puis autre joueur choisi », le début devient :

> ce joueur affiché, écrire un autre de ses rounds, au score différent pour que son index change, puis toucher de nouveau son onglet. Vérifier que l'index affiché a changé : sinon l'étape ne prouve rien, écrire un round d'un autre score. Toucher alors l'onglet de Manu.

La suite, « Le nouvel index s'efface […] », ne change pas. Le contrôle à l'écran est nécessaire : un trou est plafonné au par + 4, donc deux scores différents peuvent donner le même différentiel.

`access.md`, « Champ du code pendant un second envoi », avant la phrase sur le limiteur :

> Premier envoi coupé de la même façon, sur `/login` rechargé : « Connexion… » disparaît sans aucun message, le champ n'a aucune des deux marques et « Entrer » est actif.

## Risks / Trade-offs

- [Dix fichiers de test changent pour un commentaire] → le diff ne contient que des lignes de commentaire, ce que la tâche 1.2 vérifie, et `make check` rejoue les tests.
- [Le scénario du premier envoi n'a pas de test à lui] → le test du second envoi garde le même mécanisme, et la carte rejoue le premier à chaque passe sur la connexion.

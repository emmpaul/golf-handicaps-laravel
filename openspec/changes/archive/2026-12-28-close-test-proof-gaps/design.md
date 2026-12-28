# Design : combler les preuves manquantes des tests

## Context

Voir `proposal.md` pour le besoin. Une ébauche des douze correctifs, retirée depuis, a été essayée dans le dépôt : les tests visés passent, et chaque mutation du tableau rend rouge le test visé.

| Constat | Mutation du code de production | Avant | Avec le correctif |
| ------- | ------------------------------ | ----- | ----------------- |
| BUG-58 | `RequirePasscode` : la redirection porte `->setContent('gross 72')` | vert | rouge, « does not contain "72" » |
| BUG-60 | `DeleteImport::handle()` rend la main tout de suite | vert | rouge, 1 import au lieu de 0 |
| BUG-60 | la photo effacée sans `DB::afterCommit` | non essayé | rouge |
| BUG-64 | `LatestRound` trié par `->latest('played_on')` | vert | rouge, cas « inserted last » |
| BUG-64 | `LatestRound` trié par `played_on` puis `id` | non essayé | rouge, cas « inserted first » |
| BUG-63 | `, id` retiré de `Player::colorSlots()` | vert | rouge |
| BUG-69 | arrondi vers le haut dans `Whs::courseHandicap()`, puis dans `courseHandicap()` de `strokes.ts` | verts | rouges, 14 au lieu de 13 |
| BUG-39 | `strokes <= holePar` dans `score-grid.tsx` | vert | rouge |
| BUG-53 | `text-ink-2` retiré du span de l'index ; `text-meta` devenu `text-meta-12` | verts | rouges |
| BUG-54 | <code>strokes[i] &#124;&#124; ''</code> dans le span `strokes-count` | vert | rouge, « » au lieu de « 0 » |
| BUG-55 | `path.startsWith('/build/')` retiré de `isPageRequest` | vert | rouge |

« Avant » parle du test visé, pas de la suite : d'autres tests rougissent sous certaines de ces mutations.

## Goals / Non-Goals

**Goals :**

- Chaque test touché rougit sous la mutation que son en-tête ou son commentaire nomme.
- Aucun test ne touche à `reports/perf/`.

**Non-Goals :**

- Ajouter du code de production pour faciliter un test, comme un dossier de rapports réglable.

## Decisions

### D1. Le rapport de mesure dans un dossier temporaire (BUG-62)

`beforeEach` choisit un dossier sous `sys_get_temp_dir()`, le garde dans une propriété du test, puis le donne à `$this->app->setBasePath()`. La commande écrit par `base_path()` : elle suit sans changer. L'application est recréée à chaque test, le chemin ne fuit donc pas.

Le nettoyage part toujours de la propriété, avec `@unlink` du rapport puis `@rmdir` de chaque dossier, comme dans `WorkerHeartbeatTest`. Il MUST NOT appeler `File::deleteDirectory(base_path())` : si `beforeEach` échouait avant `setBasePath()`, cette ligne effacerait le dépôt.

Écarté :

- **Une adresse de test que personne ne mesure**, `golf.example` : le test écrirait toujours dans le vrai dossier.
- **Un faux de `File`** : le test ne prouverait plus que le fichier existe.

### D2. « Même jour » sur la page d'accueil, sans l'aide de l'index (BUG-64)

Le scénario va dans `HomePageTest`, par `GET /`. La version évidente ne prouve rien : la table a un index sur `(played_on, created_at)`, et PostgreSQL, en le lisant, rend le bon round même quand la requête ne trie que par `played_on`. Essayé : ce test-là reste vert sous la mutation.

Le test joue donc `DB::statement('set local enable_indexscan = off')` avant la requête. Le réglage meurt avec la transaction du test. Deux cas, avec PAYNES VALLEY toujours enregistré à 12 h et BETHPAGE BLACK à 11 h :

- « inserted last », PAYNES VALLEY écrit en second, attrape un tri par `played_on` seul ;
- « inserted first », PAYNES VALLEY écrit en premier, attrape un départage par `id`.

`RoundListTest` ne change pas : l'issue 93 le retire avec le paramètre `$limit`, une fois cette preuve en place.

### D3. Une transaction ouverte à la main (BUG-60)

`DB::beginTransaction()`, la suppression, l'attente de 0 import, puis `DB::rollBack()`. Plus de `catch` : un refus de `DeleteImport` ou une erreur SQL fait échouer le test.

Écarté : garder `DB::transaction()` et filtrer l'exception par son message. Plus long, pour la même preuve.

### D4. L'attente du score avant celle des noms (BUG-58)

`assertDontSee('72')` vient avant `assertDontSee('Gab')` et `assertDontSee('Manu')`. Une page entière qui fuirait contient les trois : placée après, l'attente du score ne serait jamais lue. Le « 88 » part, car la page ouverte par défaut est celle de Gab.

### D5. Un index de 10,0 dans la table partagée (BUG-69)

Index 100 dixièmes à 71,4 / 144, par 71 : (100 × 144 / 113 + 714 − 710) / 10 = 13,14, donc 13. L'arrondi vers le haut donne 14. Les deux tests qui comptent les cas passent de cinq à six.

### D6. Le test du par corrigé sur place (BUG-39)

L'issue 89 demande d'écrire la preuve puis de supprimer l'ancien test. Or l'issue 97 (L30-2) a établi que ce test est le seul à tenir le fond et la bordure `signal` d'une case sous le par. Une seule réécriture sert les deux : la mise en place devient `cardEditorState(REFERENCE_CARD)`, l'attente du trou 7 (4 sur un par 5) reste, et la case au par devient le trou 3 (3 sur un par 3). L'ancien contenu disparaît. L'issue 97 n'a plus rien à faire sur L30-2.

### D7. L'environnement remis tel quel (BUG-65)

`loadConfigUnder()` copie `$_ENV` et `$_SERVER` avant de les modifier et les remet entiers. Une clé absente redevient absente, sans cas particulier. `getenv()` garde son traitement actuel, déjà correct.

La preuve est un test jetable, non versionné : aucun code de production n'est en jeu, et un test permanent d'une aide de test ne garderait rien de l'application.

### D8. Des identifiants écrits à la main (BUG-63)

Ada, d'identifiant `…002`, est insérée avant Zoe, d'identifiant `…001`, au même instant. L'ordre d'insertion et l'ordre des identifiants s'opposent. Les valeurs attendues ne changent pas : Zoe 0, Ada 1.

### D9. Pas d'ADR ni de passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte ne change : il n'y a rien à voir à l'écran.

## Risks / Trade-offs

- [Sans index, l'ordre de deux lignes égales dépend de PostgreSQL] → il ne joue que sous mutation. Avec le bon tri, aucune égalité ne reste et le test ne peut pas devenir instable. La mutation, rejouée trois fois, a rougi trois fois.
- [`setBasePath()` déplace aussi les autres chemins de l'application pendant `PerfProbeCommandTest`] → la commande n'en lit aucun autre, et les tests du fichier passent.
- [Les issues 93, 95 et 97 touchent aux mêmes fichiers] → elles passent après celle-ci, comme elles le disent.

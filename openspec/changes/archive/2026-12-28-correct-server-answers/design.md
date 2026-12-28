# Design : corriger les réponses fausses du serveur

## Context

Voir `proposal.md` pour le besoin. Chaque constat a été vérifié le 2026-12-28, par un test jetable ou sur le service réel :

- `IncoherentRoundCard` porte déjà la liste des `Problem`, mais son message est `RoundCardChecks::problemCountLabel()`. `bootstrap/app.php` rend ce message, en toast ou en `{ "error" }`. `groupedMessages()` (`editor-save-bar.tsx`) fait le regroupement de l'éditeur.
- Deux erreurs 529 de l'IA à travers la file donnent `failed`, « SGT injoignable ». `failed()` reçoit l'exception de la dernière tentative. `SgtClient` enveloppe toutes ses erreurs HTTP dans `SgtUnavailable`. Le SDK d'IA lève une `Laravel\Ai\Exceptions\AiException` (réseau, 402, 429, 502 à 504, 529) ou laisse passer une `Illuminate\Http\Client\RequestException` (400, 401, 500).
- `SgtClient::scorecard()` rend tout corps reçu en 200 sans le contrôler : une page HTML de maintenance part à l'IA comme un JPEG, et le refus de l'API, une erreur 400, sort en `RequestException`. La liste, elle, est contrôlée par `SgtCoursesPage`.
- Les deux requêtes vers SGT prennent 40 s au plus. L'appel à l'IA prend 60 s, mais le SDK le refait une fois quand `Retry-After` vaut 10 s ou moins : lui seul peut mener la recherche aux 120 s.
- `POST /players` avec `name[]=Gab` : 500 « Array to string conversion ». Laravel passe à la règle `uniqueName` même quand `string` a échoué.
- Les six écritures sur `/rounds/12` et `/imports/12` : 405. Une route sans `whereUuid()` répond 404 avec une session, 401 en JSON sans session, et `missing()` rend « Import introuvable » aussi pour « 12 ». Les routes `/courses/ratings/{courseRating}` font déjà ainsi.
- `SaveImportCorrection` sur un import supprimé lève `ImportBeingRead`.
- `SgtCourseMatcher` : « 東京 » se normalise en `''`, que `str_contains` trouve partout. Dans l'autre sens, un parcours SGT « 東京 » est proposé pour tout nom de même par. « 東京 & 大阪 » et « & » se normalisent en `and`, parce que « & » devient « and » avant le retrait des autres caractères : au par 72, la liste de référence leur propose « Diamond Hawk Golf Course & Pub », et un parcours SGT « 東京 & 大阪 » est proposé pour « HIGHLAND LINKS ».
- `VirtualMatchSuggestion` trie « Gab » avant « alex ».
- `DemoRoundsSeeder` et `DemoImportsSeeder` vident leur dossier de photos sans regarder la base.
- Les trois imports de `DemoImportsSeeder` n'ont pas de round : supprimer les rounds ne les supprime pas.
- Service `backup` tué pendant un dump : `golf-<horodatage>.dump.partial` reste après le redémarrage et la sauvegarde suivante.

## Goals / Non-Goals

**Goals :** corriger chaque bogue là où il naît, avec les mécanismes déjà en place (exceptions du domaine, liaison de route, règles de validation).

**Non-Goals :** changer le rendu des `DomainException`, les délais ou le nombre d'essais de la recherche, la durée de vie des toasts.

## Decisions

### D1. Le refus porte les messages, regroupés dans `RoundCardChecks`

`RoundCardChecks::problemSummary(array $problems): string` compte les messages identiques, garde l'ordre de première apparition, ajoute « (×n) » au-delà de un et joint par « · ». `IncoherentRoundCard` en fait son message. `bootstrap/app.php` ne change pas.

`RoundCardChecks::problemCountLabel()` n'a plus d'appelant : la méthode part, avec son test « the problem count reads in French ». La fonction du même nom de `round-checks.ts` reste, pour le bouton de l'éditeur ; son commentaire ne parle plus du refus du serveur.

Le regroupement existe alors en PHP et en TypeScript, comme les contrôles eux-mêmes (ADR 0009). Écarté : envoyer la liste au front pour qu'il la mette en forme ; un client JSON n'aurait toujours pas le texte.

### D2. La note d'un échec se lit sur la dernière exception

Dans `LookUpCourseRating::failed()` :

| Exception reçue | Note |
| --- | --- |
| `AiException` ou `RequestException` | « Lecture IA indisponible » |
| `TimeoutExceededException` | « Lecture IA indisponible » |
| `SgtUnavailable` et toute autre | « SGT injoignable » |

- Le texte vient de `ReadingFailure::AI_UNAVAILABLE`, la constante de la lecture d'une photo.
- `RequestException` désigne l'IA parce que `SgtClient` n'en laisse sortir aucune et, avec le contrôle ci-dessous, ne lui donne plus une réponse de SGT qui n'est pas une image.
- Le délai dépassé désigne l'IA parce que SGT ne peut pas occuper plus de 40 des 120 secondes.
- Les autres pannes (base de données, worker tué) gardent la note d'aujourd'hui, faute de texte décidé ; la spec le dit. Le journal garde l'exception.

`SgtClient::scorecard()` lève `SgtUnavailable` quand le corps ne commence pas par la signature d'un JPEG, les octets `FF D8 FF`. La file réessaie, puis la note est « SGT injoignable », et aucun appel à l'IA n'est fait. Le contrôle porte sur les octets et non sur `Content-Type`, que le serveur peut mal annoncer. Une image JPEG qui n'est pas une carte passe : l'IA le dit, et la recherche finit en « Lecture IA impossible », comme aujourd'hui.

Écarté : une exception `AiUnavailable` autour de l'appel, une classe de plus pour la même décision ; noter l'étape en cours sur la ligne, qui demanderait une colonne.

### D3. `bail` sur le nom d'un joueur

`PlayerNameRequest` commence ses règles par `bail` : `uniqueName` ne reçoit qu'un texte valide, et un nom trop long ne lance plus de requête. Le message de la règle `string` reste celui de Laravel, comme pour l'alias : l'interface n'envoie jamais cette forme.

### D4. Les écritures perdent `whereUuid()`

`whereUuid()` part de `PUT` et `DELETE /rounds/{round}`, `DELETE /imports/{import}`, `PUT …/correction`, `POST …/round` et `POST …/reading`. `HasUuids` refuse alors l'identifiant avant toute requête SQL. Les routes `GET` la gardent : la route de repli leur répond déjà 404. Un commentaire dans `routes/web.php` dit pourquoi les écritures ne l'ont pas.

Écarté : une route de repli pour toutes les méthodes, qui changerait en 404 les 405 légitimes, dont celui de `/api/version`.

### D5. Une correction arrivée trop tard

Quand l'`UPDATE` ne touche aucune ligne, `SaveImportCorrection` relit l'import par `findOrFail()`, comme `SaveImportedRound` et `RetryImportReading`. `missing()` ne couvre que la liaison de route : `ImportCorrectionController` attrape donc `ModelNotFoundException` et répond 404 « Import introuvable ». L'`UPDATE` reste conditionnel, sans verrou. L'écran arrête déjà la sauvegarde sur un 404, avec « Modifications non enregistrées ».

### D6. Un nom sans lettre latine ni chiffre ne correspond à rien

Un nom est impossible à comparer quand, une fois les accents retirés et la casse réduite, il ne garde aucune lettre de a à z ni aucun chiffre. Ce contrôle porte sur le nom avant le remplacement de « & » par « and » : le « and » ajouté n'est pas une lettre du nom. `SgtCourseMatcher::match()` rend `SgtMatch::none()` quand le nom cherché est impossible à comparer, et ignore les parcours SGT dont le nom l'est. `normalizeName()` rend les mêmes noms qu'aujourd'hui : « & » reste égal à « and » dans un nom qui a des lettres.

Écarté : une garde sur le seul nom normalisé vide, qui laisse passer « 東京 & 大阪 » ; comparer les noms non latins tels quels ; les noms GSPro et SGT sont en alphabet latin, et la saisie à la main suffit pour l'exception.

### D7. Tri de la suggestion

`orderByRaw('lower(players.name)')`, l'expression de `PlayerList`, `PlayerOverview` et `PlayerStandings`. L'index unique sur `lower(name)` rend l'ordre total.

### D8. Garde des seeders avant tout effacement

- `DemoDatabaseSeeder` refuse aussi une base qui a un import. Sans cela, la garde de `DemoImportsSeeder` échouerait après l'écriture des rounds. Une base vidée à la main doit donc l'être aussi de ses imports : le test « two runs on an emptied base write the same rounds » les supprime entre ses deux passes. `make demo` recrée la base et n'est pas touché.
- `DemoRoundsSeeder` refuse quand un `Round` existe. Il ne refuse pas les joueurs : il en a besoin.
- `DemoImportsSeeder` refuse quand un `Import` existe. Cela couvre les rounds venus d'un import, dont la photo est sous `imports/` : l'import vit aussi longtemps que son round.

Les trois lèvent une `RuntimeException` au même texte, gardé dans `DemoSeeder` : « Le jeu de démonstration ne s’écrit que sur une base sans joueur, round ni import : lancer make demo. » Un dossier de photos sans ligne en base est toujours vidé.

### D9. Les fichiers partiels partent au début de la passe

`rm -f /backups/golf-*.dump.partial` devient la première commande de la boucle de `backup`. Un seul conteneur écrit dans ce volume, une passe à la fois : au début d'une passe, tout `.partial` est un reste. Essayé le 2026-12-28 sur le service réel : le reste part, les sauvegardes réussies restent.

Écarté : `trap` sur l'arrêt, qui ne voit ni `SIGKILL` ni une coupure de courant ; une purge par âge, qui garderait le reste 14 jours.

Aucune ADR : aucune de ces décisions ne change l'architecture.

## Risks / Trade-offs

- [Une carte forgée avec beaucoup de valeurs fausses donne un toast long] → l'éditeur bloque l'enregistrement avant l'envoi, et le regroupement réduit le cas courant des cases vides.
- [Le regroupement diverge entre PHP et TypeScript] → les mêmes textes en littéraux dans les tests des deux côtés.
- [Une mise à jour du SDK change ses exceptions] → un test fait passer une erreur 529 et une erreur 401 par la file.
- [Un JPEG abîmé après sa signature passe le contrôle, et le refus de l'IA donne « Lecture IA indisponible »] → accepté : une réponse coupée avant la longueur annoncée est déjà une erreur de connexion, et décoder l'image entière n'apporterait que ce cas.
- [Un fichier partiel reste jusqu'à la passe suivante] → un redémarrage lance une passe tout de suite ; sinon 24 h au plus.

## Migration Plan

Rien à migrer. Au premier déploiement, `backup` est recréé et sa première passe retire les fichiers partiels déjà présents. Retour arrière : annuler les commits.

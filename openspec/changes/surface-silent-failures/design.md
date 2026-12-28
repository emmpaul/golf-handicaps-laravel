# Design : montrer les échecs que l'écran passe sous silence

## Context

Voir `proposal.md` pour le besoin. Les chemins sont sous `resources/js/`.

- `drain()` (`lib/photo-queue.ts`) efface la photo après la réponse du serveur. Un effacement raté rejette `flush()` : le compte des photos déjà envoyées est perdu, et `choose()` (`import-upload.tsx`) n'attrape rien.
- `transact()` rejette avec `null` sur `transaction.onerror`. `transaction.error` n'est posé qu'à l'abandon, qui suit toujours une requête en erreur. Vérifié avec `fake-indexeddb` : `error` donne `null`, `abort` donne `ConstraintError`.
- `uploadPhoto()` (`lib/photo-sync.ts`) lit le sort de sa photo dans la table `settled`, sinon dans une relecture de la base. Une relecture qui échoue rejette, et `choose()` n'attrape rien. `sendPendingPhotos()` inscrit dans la table toutes les clés de son passage, alors qu'`uploadPhoto()` ne retire que la sienne.
- `sendingElsewhere` ne change que par un message d'un autre onglet. Un onglet fermé n'envoie pas de message, mais le navigateur rend son verrou `golf-offline-photos`. Un onglet ouvert pendant un envoi n'a reçu aucun message, et un onglet qui garde ou retire une photo publie son propre `sending: null`, qui efface la clé en cours chez les autres. Dans ces deux cas, « Retirer » est actif sur la photo qui part, contre la spec `loading-feedback`.
- L'événement `networkError` d'Inertia 3.9.1 ne porte que l'erreur, avec l'adresse mais sans la méthode. Une lecture et une écriture partagent `/players` et `/rounds`.
- `queued` (`autosave.ts`) reste vrai après un échec, alors que le minuteur du renvoi porte déjà la modification. Le renvoi part sans `keepalive` : le navigateur peut l'interrompre à la fermeture, et le doublon `keepalive` est alors le seul envoi qui arrive.
- `decodePhoto()` écrit `getContext('2d')?.drawImage(…)` : sans contexte, rien n'est dessiné et `toBlob` rend un JPEG vide.

## Goals / Non-Goals

**Goals :** `flush()` rend toujours ce qui est parti, quoi que fasse le stockage ; aucune promesse rejetée sans gestionnaire dans la file, son envoi et l'écran Importer. Le rejet qu'Inertia laisse pour une lecture sans réseau n'en fait pas partie (D6).

**Non-Goals :** réessayer un effacement, retenir d'une ouverture à l'autre qu'une photo est déjà reçue, réunir les deux `showError` (issue 94, L19-2).

## Decisions

### D1. `transact()` rejette à l'abandon seulement

Le gestionnaire `transaction.onerror` part ; `onabort` rejette avec `transaction.error`, qui porte alors la cause, quota dépassé compris.

### D2. `drain()` ne rejette plus pour une erreur du stockage

- **Effacement raté.** L'issue du serveur compte quand même : la photo entre dans `sentKeys` ou `rejected`. Sa clé est retenue le temps du passage, et la photo suivante est la plus ancienne dont la clé n'est pas retenue. Sans cela, la même photo repartirait sans fin.
- **Lecture ratée.** Le passage s'arrête avec `stopped: true` et rend ce qui est déjà parti.

Le message et le rechargement de la liste viennent alors du code existant de `sendPendingPhotos()`. Au prochain passage, le serveur répond 200 à la clé déjà reçue et la photo s'efface ; elle compte dans « N photos envoyées. », comme toute photo envoyée.

Pour une photo refusée et pas effacée, la spec demandait déjà d'afficher le refus : même traitement, il revient au prochain envoi.

Écarté : attraper l'erreur dans `choose()`, qui ne sait plus ce qui est parti ; arrêter l'envoi au premier effacement raté, qui retiendrait des photos que le serveur peut recevoir.

### D3. Le sort d'une photo choisie se note le temps de son envoi

`settled` reste, mais ne retient plus que les photos choisies dont `uploadPhoto()` attend le sort (BUG-50) :

- `uploadPhoto()` y inscrit sa clé, sans sort, au moment où elle pose `uploading`. Elle lit son sort et retire la clé dans le `finally` qui remet `uploading` à `null`, donc aussi après un 401 ou une erreur.
- `sendPendingPhotos()` y note `sent` ou `rejected`, à chaque passage de l'onglet, pour les seules clés inscrites. La condition sur `ownKey` et `state.uploading` part.

`uploadPhoto()` rend, dans cet ordre :

1. `login` si son passage a reçu un 401 ;
2. le sort noté, `sent` ou `rejected`, que la réponse soit venue de son passage ou d'un autre passage du même onglet, et même si son passage s'est arrêté ensuite ;
3. sinon, ce que dit une relecture de la file : `sent` si la photo n'y est plus (un autre onglet l'a envoyée), `kept` si elle y est encore ou si la lecture échoue.

Hors ligne avant l'envoi, le sort reste `kept`. `UploadFate` garde ses cinq valeurs.

Le point 2 passe avant la relecture : une photo reçue mais pas effacée est encore dans la file, et l'écran dirait « Photo gardée ». Le cas à tenir : le téléphone n'efface plus, un passage de fond envoie K1, l'utilisateur choisit K2, ce passage l'envoie aussi (201), puis le passage d'`uploadPhoto()` renvoie K1 et reçoit un 500. K2 est `sent`. Vérifié dans une copie avec D2 en place : cette règle passe les cinq cas de la tâche 1.5, et chacune des deux dernières variantes écartées ci-dessous en rate au moins un.

Écarté :

- Retirer `settled`, comme le demande le constat L19-1 de l'issue 94. Il s'appuie sur un fait que D2 rend faux : une clé notée était toujours déjà effacée de la file. L'issue 86 demande de choisir entre BUG-50 et L19-1 ; c'est BUG-50.
- Rendre `kept` dès que le passage s'arrête, sans relecture. Une photo partie par un autre onglet serait dite gardée quand la suivante échoue, ce que le code actuel ne fait pas.
- Une seule variable, remise à zéro à chaque `uploadPhoto()`. Elle règle le cas de K2, mais deux envois peuvent se chevaucher : quitter l'écran Importer puis y revenir rend les tuiles actives pendant le premier. Le second prendrait la place du premier, dont le sort serait perdu.

### D4. Les deux nouveaux messages d'erreur

`UNREADABLE_MESSAGE` et `NOT_REMOVED_MESSAGE` rejoignent les autres messages dans `lib/photo-sync.ts`, qui exporte son `showError`. Dans `usePendingPhotos()`, une lecture ratée ne touche pas à l'état affiché. Une variable de l'effet retient que le message a été montré : il revient à la prochaine ouverture de l'écran, pas avant. Une lecture dépassée par une plus récente, ou finie après la fermeture de l'écran, ne dit rien.

### D5. Les onglets savent quelle photo part, et quand c'est fini

**Quelle photo part.** Seuls les messages de `drain()` portent `sending` ; ceux d'`enqueue()` et de `remove()` disent seulement que la file a changé, et ne touchent pas à `sendingElsewhere`. À l'ouverture du canal, l'onglet publie `{ type: 'ask' }`. Un onglet qui envoie répond par son message `changed` avec la clé en cours ; les autres ignorent la question, sans prévenir leurs abonnés.

**Quand c'est fini.** À un message qui annonce un envoi, l'onglet demande le verrou `golf-offline-photos`, avec une seule demande en attente à la fois. Quand il l'obtient, plus personne n'envoie : `sendingElsewhere` revient à `null`, les abonnés sont prévenus et le verrou est rendu aussitôt. Une demande refusée est ignorée.

Sans `navigator.locks`, la question et sa réponse marchent, mais l'envoi d'un onglet fermé reste affiché, comme aujourd'hui. Tout navigateur qui a `crypto.randomUUID`, exigé pour garder une photo, a aussi les verrous.

Écarté : un délai, trop court pour un envoi de 60 s ou trop long pour le joueur ; un message sur `pagehide`, absent quand le navigateur tue l'onglet ; limiter la règle aux onglets déjà ouverts, alors que `loading-feedback` demande « Retirer » désactivé sur la photo en cours sans exception.

### D6. Le client HTTP marque les écritures ratées

`installOfflineHandling()` enveloppe le client HTTP d'Inertia par `http.getClient()` et `http.setClient()`, l'API publique. Quand une requête autre que `GET` rejette, l'erreur entre dans un `WeakSet`, puis repart telle quelle. `networkError` affiche le message seulement pour une erreur de cet ensemble. Vérifié avec le vrai routeur : l'erreur reçue par `networkError` est l'objet rejeté par le client. Le compteur `pendingWrites` et l'écouteur `finish` partent ; `start` reste pour oublier la copie d'une page. La fonction rendue remet le client d'origine.

`networkError` n'est pas annulé pour une lecture. Inertia 3.9.1 rejette alors la promesse de la requête, et `RequestStream.send()` ne l'attrape pas : la console montre un rejet non géré `HttpNetworkError`. C'est déjà le cas d'une lecture qui échoue seule ; une lecture qui échoue pendant une écriture le donne maintenant aussi. Il est sans effet à l'écran. Annuler l'événement le ferait taire, mais cacherait aussi l'échec d'un préchargement à `onPrefetchError`, qu'Inertia n'appelle pas dans ce cas.

Écarté : comparer l'adresse de l'erreur à celles des écritures en cours, faux pour `/players` et `/rounds` ; `onNetworkError` dans `visitOptions`, qu'Inertia ignore, car il ne lit les rappels que dans les options de l'appel.

### D7. Correction et photo vide

- `settle()` remet `queued` à `false` dans la branche `failed`, avant de programmer le renvoi.
- Tant que le dernier envoi a échoué (`saved === null`), `send()` passe `keepalive: true` à `fetchWrite`. Cela vaut pour le renvoi à 5 s comme pour une modification faite pendant ces 5 s, qui remplace le renvoi : le navigateur finit l'envoi après la fermeture. Le paramètre de `send()` garde seul le droit de passer outre `inFlight` : le renvoi part par `send(false)` et reste un envoi à la fois. Le premier envoi d'une correction, sans échec avant lui, ne change pas.
- `decodePhoto()` ferme l'image puis lève quand le contexte est `null`. `choose()` affiche déjà « Format de photo non lisible… » sur ce rejet. Le bogue 33 n'a été vu que dans le code : le test rouge en est la reproduction.

Écarté pour la correction : garder l'envoi `keepalive` sur `pagehide` seulement, qui laisse un doublon à chaque fermeture pendant un renvoi.

### D8. Pas d'ADR

Les ADR 0016 (file des photos) et 0020 (`fetchWrite`) restent vraies. Ce changement corrige leur mise en œuvre sans en changer une décision.

## Risks / Trade-offs

- [Un téléphone qui n'efface jamais renvoie la même photo à chaque retour au premier plan, avec « 1 photo envoyée. »] → Le serveur ne crée rien de plus, et « Retirer » reste proposé.
- [Si l'import est supprimé avant que la copie s'efface, l'envoi suivant le recrée] → Déjà vrai aujourd'hui, et noté dans l'ADR 0016. « Retirer » l'évite.
- [Un autre onglet a envoyé la photo choisie sans pouvoir l'effacer, ou la relecture échoue juste après cet envoi : si le passage d'`uploadPhoto()` ne la renvoie pas lui-même, l'écran dit « Photo gardée »] → L'onglet ne peut pas le savoir. Le message reste sans danger : la copie, si elle existe, repart et le serveur la reconnaît.
- [Un test existant attend que `flush()` rejette quand l'effacement échoue] → Il change avec la règle ; la tâche 1.3 le nomme.
- [Entre l'ouverture d'un onglet et la réponse à sa question, « Retirer » est actif sur la photo en cours] → Le temps d'un message entre onglets. Un retrait à cet instant vaut un retrait juste avant l'envoi : l'import peut être créé, et se supprime depuis la liste.
- [Avec D5, un module de test dont le canal reste ouvert demande le verrou et répond aux questions des tests suivants] → La tâche 3.1 ferme les canaux après chaque test.
- [`installOfflineHandling()` dépend du client HTTP d'Inertia] → API typée et documentée ; `make lint` (types) et les tests d'`offline.test.tsx` couvrent une mise à jour.

## Migration Plan

Aucune migration. Retour arrière : annuler les commits ; les photos gardées ont le même format.

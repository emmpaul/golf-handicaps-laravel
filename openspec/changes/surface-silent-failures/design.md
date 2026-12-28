# Design : montrer les échecs que l'écran passe sous silence

## Context

Voir `proposal.md` pour le besoin. Les chemins sont sous `resources/js/`.

- `drain()` (`lib/photo-queue.ts`) efface la photo après la réponse du serveur. Un effacement raté rejette `flush()` : le compte des photos déjà envoyées est perdu, et `choose()` (`import-upload.tsx`) n'attrape rien.
- `transact()` rejette avec `null` sur `transaction.onerror`. `transaction.error` n'est posé qu'à l'abandon, qui suit toujours une requête en erreur. Vérifié avec `fake-indexeddb` : `error` donne `null`, `abort` donne `ConstraintError`.
- `uploadPhoto()` (`lib/photo-sync.ts`) lit le sort de sa photo dans la table `settled`, sinon dans une relecture de la base.
- `sendingElsewhere` ne change que par un message d'un autre onglet. Un onglet fermé n'envoie pas de message, mais le navigateur rend son verrou `golf-offline-photos`.
- L'événement `networkError` d'Inertia 3.9.1 ne porte que l'erreur, avec l'adresse mais sans la méthode. Une lecture et une écriture partagent `/players` et `/rounds`.
- `queued` (`autosave.ts`) reste vrai après un échec, alors que le minuteur du renvoi porte déjà la modification.
- `decodePhoto()` écrit `getContext('2d')?.drawImage(…)` : sans contexte, rien n'est dessiné et `toBlob` rend un JPEG vide.

## Goals / Non-Goals

**Goals :** `flush()` rend toujours ce qui est parti, quoi que fasse le stockage ; aucune promesse rejetée sans gestionnaire sur ces chemins.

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

### D3. Le sort d'une photo choisie se lit sans table ni relecture

`settled` part. `uploadPhoto()` rend, dans cet ordre :

1. `login` si le passage a reçu un 401 ;
2. `sent` si la clé est dans `sentKeys` ;
3. `rejected` si `state.refusals` contient la clé, ce qui couvre un refus reçu par un autre passage du même onglet ;
4. `kept` si rien n'est parti (hors ligne) ou si le passage s'est arrêté ;
5. `sent` sinon : la file est vide, un autre passage a envoyé la photo.

La relecture par `list()` ne convient plus : une photo reçue mais pas effacée y serait encore, et l'écran dirait « Photo gardée ». Ce choix règle le bogue 50 et la table du constat L19-1. `UploadFate` garde ses cinq valeurs.

### D4. Les deux nouveaux messages d'erreur

`UNREADABLE_MESSAGE` et `NOT_REMOVED_MESSAGE` rejoignent les autres messages dans `lib/photo-sync.ts`, qui exporte son `showError`. Dans `usePendingPhotos()`, une lecture ratée ne touche pas à l'état affiché. Une variable de l'effet retient que le message a été montré : il revient à la prochaine ouverture de l'écran, pas avant. Une lecture dépassée par une plus récente, ou finie après la fermeture de l'écran, ne dit rien.

### D5. Le verrou dit quand l'autre onglet a fini

À un message qui annonce un envoi, l'onglet demande le verrou `golf-offline-photos`, avec une seule demande en attente à la fois. Quand il l'obtient, plus personne n'envoie : `sendingElsewhere` revient à `null`, les abonnés sont prévenus et le verrou est rendu aussitôt. Une demande refusée est ignorée.

Sans `navigator.locks`, rien ne change. Tout navigateur qui a `crypto.randomUUID`, exigé pour garder une photo, a aussi les verrous.

Écarté : un délai, trop court pour un envoi de 60 s ou trop long pour le joueur ; un message sur `pagehide`, absent quand le navigateur tue l'onglet.

### D6. Le client HTTP marque les écritures ratées

`installOfflineHandling()` enveloppe le client HTTP d'Inertia par `http.getClient()` et `http.setClient()`, l'API publique. Quand une requête autre que `GET` rejette, l'erreur entre dans un `WeakSet`, puis repart telle quelle. `networkError` affiche le message seulement pour une erreur de cet ensemble. Vérifié avec le vrai routeur : l'erreur reçue par `networkError` est l'objet rejeté par le client. Le compteur `pendingWrites` et l'écouteur `finish` partent ; `start` reste pour oublier la copie d'une page. La fonction rendue remet le client d'origine.

Écarté : comparer l'adresse de l'erreur à celles des écritures en cours, faux pour `/players` et `/rounds` ; `onNetworkError` dans `visitOptions`, qu'Inertia ignore, car il ne lit les rappels que dans les options de l'appel.

### D7. Correction et photo vide

- `settle()` remet `queued` à `false` dans la branche `failed`, avant de programmer le renvoi.
- `decodePhoto()` ferme l'image puis lève quand le contexte est `null`. `choose()` affiche déjà « Format de photo non lisible… » sur ce rejet. Le bogue 33 n'a été vu que dans le code : le test rouge en est la reproduction.

### D8. Pas d'ADR

Les ADR 0016 (file des photos) et 0020 (`fetchWrite`) restent vraies. Ce changement corrige leur mise en œuvre sans en changer une décision.

## Risks / Trade-offs

- [Un téléphone qui n'efface jamais renvoie la même photo à chaque retour au premier plan, avec « 1 photo envoyée. »] → Le serveur ne crée rien de plus, et « Retirer » reste proposé.
- [Si l'import est supprimé avant que la copie s'efface, l'envoi suivant le recrée] → Déjà vrai aujourd'hui, et noté dans l'ADR 0016. « Retirer » l'évite.
- [Un test existant attend que `flush()` rejette quand l'effacement échoue] → Il change avec la règle ; la tâche 1.3 le nomme.
- [`installOfflineHandling()` dépend du client HTTP d'Inertia] → API typée et documentée ; `make lint` (types) et les tests d'`offline.test.tsx` couvrent une mise à jour.

## Migration Plan

Aucune migration. Retour arrière : annuler les commits ; les photos gardées ont le même format.

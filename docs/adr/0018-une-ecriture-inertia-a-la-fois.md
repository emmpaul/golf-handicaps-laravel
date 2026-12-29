# 0018. Une écriture Inertia à la fois

## Statut

Acceptée, 2026-12-24 (changement OpenSpec `single-write-outcome`).

## Contexte

Chaque écran traduisait à sa façon les rappels d'une visite Inertia. Aucun ne couvrait toutes les fins, et l'éditeur de round prenait l'absence de refus pour une réussite : hors ligne, le nom d'un nouveau joueur se perdait (issue GitHub 70).

Deux faits d'Inertia 3.9.1 cadrent la décision :

- Une visite finit de six façons : acceptée, refusée sous un champ, refusée par un toast, coupée par le réseau, arrêtée par une erreur HTTP, interrompue. Seul `onFinish` les suit toutes, et il ne dit pas laquelle a eu lieu. Un refus par toast passe même par `onSuccess`.
- Une visite sans `async` interrompt la précédente. Un second envoi peut donc couper le premier alors que le serveur l'a déjà reçu, et sa réponse, refus compris, est perdue.

La page Parcours avait déjà sa règle « une écriture à la fois », écrite pour elle seule.

## Alternatives

- **Des visites `async`**, qui ne s'interrompent pas : deux réponses peuvent arriver dans le désordre, et la plus ancienne remplacerait la page de l'autre.
- **Un verrou unique dans un module global** : il désactiverait des boutons qui doivent rester actifs, et survivrait à la page.
- **`router.on('start' | 'finish')`**, comme `lib/prefetch.ts` et `lib/offline.ts` : il dirait qu'une écriture est en cours, pas laquelle ni comment elle finit.

## Décision

- **Un module, `resources/js/lib/single-write.ts`.** Toute écriture par visite Inertia y passe, présente et future. Aucun écran ne lit plus les rappels d'Inertia.
- **Quatre issues**, rendues une seule fois par `writeCallbacks` : `accepted` (avec la page et le flash), `left` (la réponse ouvre une autre page), `refused` (avec les erreurs de champ, vides pour un toast) et `unanswered`. Cette dernière est l'issue par défaut : une fin non reconnue ne passe jamais pour une réussite.
- **Un hook tient l'attente.** Le composant qui possède tous les boutons d'envoi appelle `useSingleWrite` une fois. `writing !== null` désactive ces boutons, et sa valeur dit où afficher l'attente. Les champs restent modifiables. Après `left`, `writing` reste, pour qu'aucun bouton ne se réactive avant la page suivante.
- **Chaque écran garde sa liste de boutons**, son texte d'attente et sa réaction à l'issue.
- **Hors de la règle** : la page de connexion et « Se déconnecter », qui n'ont chacune qu'un envoi ; la sauvegarde automatique d'une correction et la file des photos, qui passent par `fetch` et ne s'interrompent pas.

## Conséquences

- Un nouvel écran qui écrit choisit où appeler le hook et ce que vaut `writing` ; il n'a pas à connaître l'ordre des rappels.
- Une mise à jour d'Inertia qui change cet ordre se corrige dans un fichier, et dans l'adaptateur de test `resources/js/tests/writes.ts`, qui le recopie. Les tests des écrans simulent les verbes du routeur. Une vraie visite se joue sous jsdom avec `createInertiaApp` et un client HTTP simulé, comme dans `resources/js/tests/pages/login-visit.test.tsx` ; pour les écritures de ce module, la passe navigateur, réseau coupé, reste la seule confrontation avec la bibliothèque.
- La navigation n'est pas bloquée : un lien ou un onglet touché pendant un envoi l'interrompt encore. `unanswered` ne dit pas si le serveur a fait l'écriture.
- Une issue `left` qui ne démonterait pas le composant laisserait ses boutons désactivés. Aucun écran n'est dans ce cas.

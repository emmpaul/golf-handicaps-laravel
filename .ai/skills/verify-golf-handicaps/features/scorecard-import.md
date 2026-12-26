# Import d'une carte

## Sub-features

- Page `/import` : envoi d'une photo, liste des imports avec leur état (en attente, échec, à vérifier).
- Écran de vérification `/imports/{import}` : la lecture de l'IA à côté de la photo, corrigée case par case, puis enregistrée comme un round.
- Suppression d'un import.

## How to get to it (user POV)

Bouton « Importer » de la barre d'onglets, ou le lien « 1 import à vérifier » de l'accueil. Dans la liste, « Vérifier » ouvre une carte lue.

## Driving it

```bash
drive open /import
drive click link "Vérifier"
drive select "Joueur de la ligne 2" "Sean"
drive click button "Enregistrer"
```

État qui prouve : la ligne 2 annonce « lu « JULIEN » » et n'a aucun joueur, parce qu'aucun joueur ne porte ce nom. Une fois Sean choisi et la carte enregistrée, la liste `/rounds` s'ouvre avec « Round enregistré. » et 28 rounds au lieu de 27.

## Gotchas

- Échec connu : la lecture d'une photo par l'IA demande une clé d'API. Sans elle, `/import` affiche « Lecture des photos désactivée » et n'a pas de champ d'envoi. Seuls les trois imports de démonstration se pilotent : un en attente, un en échec, un à vérifier.
- L'import en attente le reste : `make demo` ne lance aucune lecture.
- Les corrections s'enregistrent seules pendant la saisie ; la page peut donc envoyer une requête après la commande.
- Une correction faite juste avant de quitter l'écran est envoyée quand même : corriger une case puis toucher « Importer » en moins d'une seconde envoie un `PUT` depuis la liste, sans message. Attendre sa réponse 204 avant de rouvrir l'import : la case garde alors la correction. `drive` est trop lent pour ce geste, un script `playwright-core` jetable le fait (voir `access.md`).
- Une valeur remise pendant l'envoi de l'autre part aussi : avec le premier `PUT` retardé par `page.route`, passer une case de 5 à 6 puis à 5 envoie deux `PUT`, 6 puis 5, et l'import rouvert affiche 5.
- Un jeton périmé (419) se simule par `page.route` sur `**/imports/*/correction` : Chrome envoie `Sec-Fetch-Site`, donc le serveur ne rend jamais de 419 ici. Un seul 419 : `PUT`, `GET` de la page, `PUT`, et l'indicateur passe de « Enregistrement… » à « Enregistré » sans montrer d'échec. Deux de suite : « Modifications non enregistrées », puis un nouvel essai environ 5 s plus tard et « Enregistré ». La console porte une erreur par 419 : elle est attendue.
- Une suppression à la fois : pendant « Suppression de l’import… », les boutons de la feuille sont désactivés, mais toucher le voile la referme. Dans la liste, « Supprimer » est alors désactivé sur tous les imports, « Ouvrir l'écran de correction vide » aussi sur l'import supprimé, et « Vérifier » reste actif sur l'import à vérifier. Un message éphémère couvre le haut du voile : attendre sa sortie, ou toucher plus bas.
- Une photo gardée hors ligne ne se pilote pas (voir `access.md`).
- Quand une lecture se termine page ouverte, les actions de l'import, corbeille comprise, entrent en 250 ms. `drive` attend 400 ms de calme avant de capturer : une capture montre toujours l'état final, jamais l'entrée.

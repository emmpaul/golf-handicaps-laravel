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

État qui prouve : la ligne 2 annonce « lu « JULIEN » » et n'a aucun joueur, parce qu'aucun joueur ne porte ce nom. Une fois Sean choisi et la carte enregistrée, la liste `/rounds` s'ouvre avec « Round enregistré. » et 26 rounds au lieu de 25.

## Gotchas

- Échec connu : la lecture d'une photo par l'IA demande une clé d'API. Sans elle, `/import` affiche « Lecture des photos désactivée » et n'a pas de champ d'envoi. Seuls les trois imports de démonstration se pilotent : un en attente, un en échec, un à vérifier.
- L'import en attente le reste : `make demo` ne lance aucune lecture.
- Les corrections s'enregistrent seules pendant la saisie ; la page peut donc envoyer une requête après la commande.
- Une photo gardée hors ligne ne se pilote pas (voir `access.md`).
- Quand une lecture se termine page ouverte, les actions de l'import, corbeille comprise, entrent en 250 ms. `drive` attend 400 ms de calme avant de capturer : une capture montre toujours l'état final, jamais l'entrée.

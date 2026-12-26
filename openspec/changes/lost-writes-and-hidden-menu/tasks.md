# Tasks

Chaque mutation nommée s'écrit dans le commentaire du fichier de test. Une mutation s'essaie puis se retire avant la suivante.

## 1. Photo non écrite (design D1)

- [x] 1.1 RED : dans `tests/Feature/Imports/CreateImportTest.php`, envoyer la photo de référence comme la file du téléphone (JSON, sans `X-Inertia`) vers un disque dont le dossier `imports` n'est pas inscriptible. Attendu : 500, aucun import, aucune lecture en file ; puis, le dossier de nouveau inscriptible, la même clé répond 201 et crée un seul import avec sa photo. Mutation : le retour de `put()` ignoré.
- [x] 1.2 GREEN : `CreateImport` efface puis lève quand `put()` rend `false`.

## 2. Retour à la valeur enregistrée (design D2)

- [x] 2.1 RED : dans `resources/js/components/round-editor/autosave.test.ts`, les trois scénarios de la spec. Mutations : la comparaison à `saved` avant l'envoi en cours ; `saved` gardé après un échec.
- [x] 2.2 GREEN : corriger `send()` et `settle()` de `autosave.ts`.

## 3. Base locale rouverte (design D3)

- [x] 3.1 RED : dans `resources/js/lib/photo-queue.test.ts`, les deux scénarios de la spec. Mutations : la promesse rejetée gardée ; `transact()` sans réouverture.
- [x] 3.2 GREEN : corriger `open()` et `transact()` de `photo-queue.ts`.

## 4. Liste au-dessus de la barre (design D4)

- [x] 4.1 `--z-dropdown` à 350 dans `tokens.css`, lu par `popover.tsx`. Changement de style : la preuve est la passe navigateur.

## 5. Vérification

- [x] 5.1 `ARCHITECTURE.md`, `CHANGELOG.md` et la carte `verify-golf-handicaps`.
- [x] 5.2 `make format`, `make check` et `make openspec ARGS="validate --all --strict"` au vert.
- [x] 5.3 Passe navigateur : la liste « + Ajouter » à 390 × 667, avant et après le correctif ; un score remis pendant l'envoi, puis l'import rouvert. Lire la console.
- [x] 5.4 Relire chaque scénario et nommer sa preuve.

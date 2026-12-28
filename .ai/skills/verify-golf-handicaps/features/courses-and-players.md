# Parcours et joueurs

## Sub-features

- Page `/courses` : slope moyen, puis une ligne repliable par parcours et tees, dans « À régler » ou « Confirmés ». La ligne ouverte porte la rating et le slope, saisis à la main ou proposés par Simulator Golf Tour, puis confirmés.
- Sur `/courses` aussi : recherche par nom, tees ou lieu, tri des parcours confirmés (« Difficulté », « Récents », « Nom »), dix parcours confirmés par page.
- Page `/players` : ajout d'un joueur, nouveau nom, alias reconnus sur les cartes.

## How to get to it (user POV)

Onglets « Parcours » et « Joueurs ». Sur la page d'un round, le rating mène aussi aux parcours.

## Driving it

Les actions d'un parcours n'existent que ligne ouverte : toucher d'abord son nom. À l'arrivée, « À régler », 2, liste CALA NOVA · White (« Introuvable sur SGT ») puis PAYNES VALLEY · Blue (« Proposition à confirmer »), toutes deux « Sans rating » ; « Confirmés », 1, liste BETHPAGE BLACK · Red, slope 144, « Rating 71,4 ».

```bash
drive open /courses
drive click button "PAYNES VALLEY · Blue"
drive click button "Confirmer 72,9 / 131 pour PAYNES VALLEY / Blue"
drive click button "CALA NOVA · White"
drive fill "Rating de CALA NOVA / White" "72,1"
drive fill "Slope de CALA NOVA / White" "130"
drive click button "Enregistrer" --in listitem --named "CALA NOVA / White"
```

État qui prouve : à chaque réponse, le parcours passe de « À régler » à « Confirmés », refermé, avec son slope et sa rating. À la fin, « À régler » a disparu et « Confirmés », 3, liste BETHPAGE BLACK (144), PAYNES VALLEY (131, « Rating 72,9 ») et CALA NOVA (130, « Rating 72,1 »).

```bash
drive click radio "Nom"
drive fill "Chercher un parcours" "blue pay"
drive click button "Effacer la recherche"
drive fill "Chercher un parcours" "zzz"
drive click button "Effacer la recherche"
```

État qui prouve : « Nom » met BETHPAGE BLACK, CALA NOVA, puis PAYNES VALLEY ; « blue pay » ne garde que PAYNES VALLEY · Blue, avec « 1 parcours trouvé » et le même slope moyen ; « zzz » donne « Aucun parcours pour « zzz ». », sans groupe ni tri ; effacer rend les trois parcours, toujours triés par nom.

Recherche échouée à cause de l'IA, sur un jeu de démonstration neuf : remettre la ligne en recherche, puis la finir en échec comme le fait la file, sans job ni appel à l'IA.

```bash
vendor/bin/sail artisan tinker --execute '
$rating = App\Models\CourseRating::query()->where("course_name", "PAYNES VALLEY")->where("tees", "Blue")->sole();
$rating->update(["status" => App\Domain\Courses\CourseRatingStatus::Pending, "note" => null, "sgt_course_id" => null, "sgt_course_name" => null, "sgt_course_location" => null]);
(new App\Jobs\LookUpCourseRating($rating->id))->failed(Laravel\Ai\Exceptions\ProviderOverloadedException::forProvider("anthropic", 529));
'
drive open /courses
drive click button "PAYNES VALLEY · Blue"
```

État qui prouve : la ligne fermée, toujours dans « À régler », montre « Recherche échouée » en rouge, puis « Lecture IA indisponible ». Ouverte, elle garde les deux et propose « Rating », « Slope » et « Enregistrer » pour la saisie à la main, puis « Relancer la recherche », sans proposition à confirmer.

```bash
drive open /players
drive fill "Nouveau joueur" "Zoé"
drive click button "Ajouter"
drive click button "Modifier" --in listitem --heading "Zoé"
drive fill "Nouvel alias de Zoé" "ZO"
drive click button "Ajouter l’alias"
```

État qui prouve : Zoé apparaît dans la liste avec « PAS D'INDEX », puis la liste « Alias de Zoé » contient ZO.

## Gotchas

- Chaque ligne ouverte a son bouton « Enregistrer » : préciser la zone. Ouvrir une ligne referme la précédente et abandonne sa saisie, sauf si son envoi attend ou vient d'être refusé.
- Une recherche, un tri ou un changement de page referme toutes les lignes.
- La pagination n'apparaît qu'au-delà de dix parcours confirmés : `make demo` n'en a que trois, donc aucune page à tourner.
- `drive` ne sait ni retarder une réponse ni envoyer une touche : un envoi en attente se prouve par un script `playwright-core` sur le Chrome de `make browser`.
- Une écriture à la fois sur `/players` : pendant l'ajout d'un joueur, « Ajouter », « Renommer », « Ajouter l’alias » et toutes les croix des alias sont désactivés. Les champs, « Modifier » et « Fermer » restent actifs, et « Enregistrement du joueur… » ne s'affiche que sous « Nouveau joueur ».
- « Relancer la recherche » interroge le vrai site Simulator Golf Tour. Ne pas s'en servir pour une preuve.
- Les apostrophes des noms sont tantôt droites, tantôt courbes : copier le nom d'un `snapshot`.
- Un joueur ne se supprime pas ; `make demo` repart de trois joueurs.
- Groupe vide : sur `/players`, « Aucun joueur. » remplace la liste, sous « Nouveau joueur » et « Ajouter ». `make demo` ne le montre pas.
- Entrent en 250 ms : sur `/courses`, le détail d'une ligne qu'on ouvre, et le parcours SGT et la proposition ou les choix d'une recherche qui se termine ligne ouverte ; sur `/players`, les formulaires ouverts par « Modifier ». `drive` attend 400 ms de calme avant de capturer : une capture montre toujours l'état final, jamais l'entrée.

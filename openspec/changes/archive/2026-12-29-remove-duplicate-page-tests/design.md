# Design : retirer les tests de pages React en double

## Context

Voir `proposal.md` pour le besoin. Le changement entier a été essayé dans une copie du dépôt, hors de l'arbre de travail :

| Mesure | Avant | Après, à l'essai |
| ------ | ----- | ----- |
| Tests Vitest (85 fichiers) | 1384 | 1379 |
| Lignes de `resources/js` couvertes | 2725 sur 2763 | 2725 sur 2763 |
| Instructions, fonctions et branches couvertes | 7285 | 7285, les mêmes |
| Lignes des fichiers de test | | 199 ajoutées, 581 retirées |

`vp check` et jscpd n'ont rien à redire. Une ligne reste couverte même si plus rien ne vérifie son résultat : la preuve d'un retrait est donc la mutation, pas la couverture.

### Mutations jouées sur la suite réduite

Les tests sont ceux du fichier de la page, sauf mention contraire.

| Constat | Mutation | Test gardé qui rougit |
| ------- | -------- | --------------------- |
| L37-1 | `disabled={busy}` retiré d'« Enregistrer », puis de « Retirer la rating » (`manual-rating-form.tsx`) | « lets $other open and fill during $write… » |
| L37-1 | libellé `save`, puis `remove`, changé dans `COURSE_WRITE_PENDING` | le même, et « clears the slope error… » |
| L37-2 | `disabled: false` dans `CourseAction` ; libellé `confirm`, puis `relaunch`, changé | le même |
| L37-3 | clé de `ManualRatingForm` avec `course.status` | « keeps the row open, « 71 » typed… » |
| L37-3 | `isConfirmed()` sans le statut | « keeps the slope 144, its bar… », `lib/courses.test.ts` |
| L37-4 | `rating: ''` toujours ; `slope: String(slope ?? 0)` | « opens one row at a time… » |
| L37-6 | « Par {candidate.par} » retiré de `sgt-outcome.tsx` | « lists the SGT candidates… » |
| L37-8 | résultat de la recherche placé sous le formulaire (`course-row.tsx`) | « shows the SGT course, its proposal… » |
| L38-1, X-tests-ts-3 | `inSection()` : <code>path === href &#124;&#124; (SECTION_PREFIXES[href] ?? [href]).some(…)</code> | **seulement** la nouvelle ligne d'`app-nav.test.tsx` (D2) |
| L38-3 | `.sort()` retiré de `meanLabel()` | « … for 6 rounds » |
| L38-3 | index remplacé par moyenne + ajustement | « … at the cap », **et lui seul** |
| L38-3 | moyenne recalculée dans la page | **aucun**, avant comme après (D3) |
| L38-9 | « Index Sean » affiché sans round | « shows the seven lines and « Pas encore d’index. »… » |
| L39-1 | tendance tirée des deux derniers différentiels | « opens Manu on « INDEX ACTUEL »… » |
| L39-2 | « hcp de jeu 12 » ajouté au résumé | les tests « sums up… » |
| L39-3 | « Aucun joueur. » remplacé | « shows « Aucun joueur. » without tabs… » |
| L40-2 | lien « Ouvrir l'écran de correction vide » désactivé par toute écriture, puis jamais | « while a failed import is read again… » |
| L40-3 | un choix vide passe à l'étape `unreadable` | « leaves the screen as it was… » |
| L40-10 | `uploadPhoto()` rend `'kept'` après un `401` | « on a 401, opens /login… » |
| L41-1 | titre placé sous la photo (`imports/show.tsx`) | « titles « Vérifier la carte »… » |
| L41-6 | « Aucun alias » remplacé par « — » | « shows « Aucun alias »… » |
| L41-7 | `min-h-8` retiré de la pastille | « shows « ALIAS » then the alias pills… » |
| L41-7 | refus affiché deux fois sous le champ (`inline-form.tsx`) | « shows the field error in an alert… » |
| L41-8 | `<svg />` dans « Golf » (`login.tsx`) | « opens on the row « Golf »… » |
| L41-10 | repère en `text-ink-2` (`round-editor.tsx`) | « shows the mark, the photo beside the grid… » |
| L42-5 | liste des rounds inversée | « abbreviates the twelve months… » |
| L43-2 | « −1 » écrit avec un tiret court | `stroke-hole-grid.test.tsx` |
| L43-5 | `NO_INDEX` changé | « greys Sean out… », « names each box… » |

### Bouchons remplacés par une fonction qui lève

| Constat | Bouchon | Résultat |
| ------- | ------- | -------- |
| L42-4 | `ThinkingOrb` dans `rounds-editor-pages` et `rounds-show` | tout reste vert : l'orbe n'est jamais montée |
| L42-3 | `matchMedia` dans `rounds-editor-pages` | tout reste vert |
| L37-9 | `scrollIntoView` dans « page of the open row » | tout reste vert |
| L41-3 | `matchMedia` dans `import-show` | deux tests rougissent : voir D4 |

## Goals / Non-Goals

**Goals :**

- Un comportement se prouve à un seul endroit, le plus proche de l'usage.
- Une aide de test a une seule copie, et chaque fichier passe seul avec `make test-frontend FILES=…`.

**Non-Goals :**

- Réduire la durée de la suite.
- Écrire un rendu commun à toutes les pages.

## Decisions

### D1. La mutation décide, pas la ressemblance

Un test part seulement si un voisin gardé rougit sous la mutation qu'il attrape, comme l'issue le demande. L'apply rejoue les mutations du tableau. Si un voisin reste vert, le test reste et le compte rendu le dit. La ligne « moyenne recalculée » fait exception : elle ne justifie aucun retrait.

### D2. La sous-page de Handicaps se prouve dans `app-nav.test.tsx` (L38-1, X-tests-ts-3)

X-tests-ts-3 croit le test « marks Handicaps as the current section… » en double ; la contre-vérification de L38-1 trouve une mutation que lui seul attrape, et l'essai la confirme. L'assertion change donc de place : une ligne `/handicaps/calcul?joueur=…` dans le `it.each` d'« AppNav current section », ajoutée avant le retrait. Ce test rend la vraie barre, ce que demande la phrase d'`handicap-index` « L'onglet Handicaps de la barre reste courant ». Une seconde ligne dans `sections.test.ts` ferait un nouveau doublon.

### D3. Un commentaire ne nomme que des mutations vraies (L38-3)

Des trois mutations écrites au-dessus de « Six rounds », seule celle du tri y rougit. Celle de l'index va au-dessus de « Plafond ». Celle de la moyenne recalculée disparaît : aucun test ne l'attrape. Combler ce trou demanderait des données que le serveur n'envoie jamais, une moyenne différente de celle de ses rounds retenus.

### D4. `matchMedia` peut manquer (L41-3)

Contrairement au constat, `import-show` lit `matchMedia` : l'orbe de « Enregistrement… » demande si l'appareil réduit les animations. Le bouchon répond « non », et `use-media-query.ts` rend la même réponse quand la fonction manque, ce qui est le cas de jsdom. Il part donc sans rien changer. Le bouchon de `thinking-orbs` reste dans ce fichier, où l'orbe est montée.

### D5. La couverture se mesure hors du projet

L'issue demande une couverture comparée, et le frontend n'a pas d'outil pour cela. Ajouter une dépendance pour une seule mesure serait trop. La section 4 des tâches installe donc `@vitest/coverage-v8` dans un répertoire temporaire du conteneur. Vitest cherche ce module par son nom, dans le projet, d'où une enveloppe qui se déclare `custom` :

```js
// <outil>/node_modules/wrap/index.mjs
import v8 from '@vitest/coverage-v8';
const self = new URL(import.meta.url).pathname;
export default {
    ...v8,
    async getProvider() {
        const provider = await v8.getProvider();
        const resolve = provider.resolveOptions.bind(provider);
        provider.name = 'custom';
        provider.resolveOptions = () => ({
            ...resolve(),
            provider: 'custom',
            customProviderModule: self,
        });
        return provider;
    },
};
```

Elle doit vivre sous `node_modules`, sinon Vite la transforme et l'exécution échoue.

### D6. Où vivent les aides

- `tests/top-row.ts` : `topRow()`. `page-top-row.test.tsx` garde sa recherche, faite dans `container`.
- `tests/rule-texts.ts` : `RULE_TEXTS`, les sept lignes écrites à la main. Elles ne sont jamais lues depuis `RULE_LINES`, le code qu'elles vérifient. `reference-round.ts` porte la carte de référence, pas des textes.
- `tests/reference-round.ts` : `REFERENCE_COURSE`. `tests/reserved-status.ts` : `waits()`.
- `tests/page-address.ts` : `inertiaAtNewRound()` gagne `Head: () => null`. Les deux tests de composants qui l'appellent ne montent pas `Head`.

Les copies des tests de composants partent dans le même lot, sinon chaque aide aurait deux versions jusqu'à l'issue 97.

### D7. Le test d'ordre de `/rounds` part (L42-5)

L'issue laisse le choix entre le retirer et lui donner une entrée non triée. Il part : la règle d'ordre de la spec `rounds` appartient au serveur, et le test des douze mois rougit si la page inverse la liste.

### D8. Les fusions refusées

- L39-3 : les deux tests « sans joueur » restent, un par scénario ; seule l'assertion « Aucun joueur. » répétée part.
- L41-7 : l'attente d'une seule alerte part. Dans ce test aucun autre formulaire n'est ouvert, donc elle ne prouvait pas l'isolement des erreurs.

### D9. Pas d'ADR ni de passe navigateur

Aucune décision d'architecture. Aucune page, aucun style, aucun texte ne change : il n'y a rien à voir à l'écran, ni dans la carte du skill `verify-golf-handicaps`.

## Risks / Trade-offs

- [Un retrait enlève la seule preuve d'une règle] → mutation rejouée avant chaque retrait (D1), couverture comparée point par point (D5).
- [Une aide partagée fausse casse beaucoup de tests d'un coup] → elle échoue bruyamment, et chaque fichier est aussi lancé seul.
- [Une mutation oubliée dans le code] → elle s'essaie seule, se retire aussitôt, et chaque section finit par un `git status` sans fichier de production.
- [L'issue 97 touche les mêmes fichiers de composants] → la factory mène les issues une à une ; elle partira de ces aides.

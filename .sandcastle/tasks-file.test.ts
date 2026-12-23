import { describe, expect, it } from 'vite-plus/test';
import {
    changedPlanFiles,
    openTasks,
    parseSections,
    planFingerprints,
} from './tasks-file.ts';

// Spec ai-pipeline « Une session par section de tâches » et « Arrêt et reprise », design D7.
// Mutation nommée : l'empreinte calculée sur le fichier brut, sans effacer l'état des cases.

const TASKS = `# Tasks

## 1. Préalables

- [ x] 1.1 Relire la proposition.
- [X] 1.2 Mettre à jour la feuille de route.

## 2. Domaine

- [ ] 2.1 RED : couvrir les scénarios :
    - ami seul la veille ;
    - plusieurs joueurs.

  Mutation nommée : \`< 7\` au lieu de \`<= 7\`.
- [-] 2.2 GREEN : écrire la Query.

## 3. Interface

- [x] 3.1 Écrire la page.

## Workflow follow-up

- Archiver après la fusion.
`;

describe('parseSections', () => {
    it('garde les trois sections numérotées et écarte « Workflow follow-up »', () => {
        expect(
            parseSections(TASKS).map(({ number, title }) => [number, title]),
        ).toEqual([
            ['1', 'Préalables'],
            ['2', 'Domaine'],
            ['3', 'Interface'],
        ]);
    });

    it("garde tout le texte d'une case écrite sur plusieurs lignes", () => {
        expect(parseSections(TASKS)[1].tasks[0]).toEqual({
            id: '2.1',
            text: '2.1 RED : couvrir les scénarios :\n    - ami seul la veille ;\n    - plusieurs joueurs.\n\n  Mutation nommée : `< 7` au lieu de `<= 7`.',
            done: false,
        });
    });

    it('tient « [ x] » et « [X] » pour faites, et « [-] » pour ouverte', () => {
        expect(
            parseSections(TASKS).flatMap(({ tasks }) =>
                tasks.map(({ id, done }) => [id, done]),
            ),
        ).toEqual([
            ['1.1', true],
            ['1.2', true],
            ['2.1', false],
            ['2.2', false],
            ['3.1', true],
        ]);
    });

    it('rend le texte de la section, titre compris, pour le prompt', () => {
        expect(parseSections(TASKS)[2].text).toBe(
            '## 3. Interface\n\n- [x] 3.1 Écrire la page.',
        );
    });

    it("n'a pas de section sans case", () => {
        expect(parseSections('## 1. Notes\n\n- un point\n')).toEqual([]);
    });
});

describe('openTasks', () => {
    it('trouve aussi une case ouverte hors des sections numérotées', () => {
        expect(
            openTasks('## 1. A\n\n- [x] 1.1 a\n\n## Suivi\n\n- [ ] prévenir\n'),
        ).toEqual([{ id: 'prévenir', text: 'prévenir', done: false }]);
    });
});

describe('changedPlanFiles', () => {
    const plan = (tasks: string, design = '# Design') => [
        { path: 'tasks.md', content: tasks },
        { path: 'design.md', content: design },
    ];
    const approved = planFingerprints(plan('- [ ] 1.1 Écrire'));

    it('ne trouve rien quand une case est cochée', () => {
        expect(changedPlanFiles(approved, plan('- [x] 1.1 Écrire'))).toEqual(
            [],
        );
    });

    it('nomme le fichier où un mot change, dans les tâches ou le design', () => {
        expect(changedPlanFiles(approved, plan('- [ ] 1.1 Lire'))).toEqual([
            'tasks.md',
        ]);
        expect(
            changedPlanFiles(
                approved,
                plan('- [ ] 1.1 Écrire', '# Design revu'),
            ),
        ).toEqual(['design.md']);
    });

    it('nomme un fichier ajouté et un fichier retiré', () => {
        expect(
            changedPlanFiles(approved, [
                { path: 'tasks.md', content: '- [ ] 1.1 Écrire' },
                { path: 'specs/rounds/spec.md', content: '# Spec' },
            ]),
        ).toEqual(['design.md', 'specs/rounds/spec.md']);
    });
});

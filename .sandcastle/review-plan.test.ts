import { describe, expect, it } from 'vite-plus/test';
import {
    isBlocking,
    planBatches,
    reviewReport,
    unreadFiles,
} from './review-plan.ts';
import type { ReviewReport } from './review-plan.ts';

// Spec ai-pipeline « Couverture de la revue » et « Revue de code », design D12.
// Mutation nommée : un fichier « skipped » tenu pour relu.

const file = (path: string, lines = 10) => ({ path, lines });
const range = (count: number, prefix: string) =>
    Array.from({ length: count }, (_, index) =>
        file(`${prefix}/${index + 1}`, 60),
    );

describe('planBatches', () => {
    it("répartit 40 fichiers de deux règles en lots d'une règle, 15 fichiers et 800 lignes au plus", () => {
        const php = range(22, 'app');
        const ts = range(18, 'resources');
        const groups = [
            { rule: 'PHP', files: php.map(({ path }) => path) },
            { rule: 'TS', files: ts.map(({ path }) => path) },
        ];

        const batches = planBatches([...php, ...ts], groups);

        // 60 lignes par fichier : 13 fichiers font 780 lignes, 14 en feraient 840.
        expect(batches.map(({ rule, files }) => [rule, files.length])).toEqual([
            ['PHP', 13],
            ['PHP', 9],
            ['TS', 13],
            ['TS', 5],
        ]);
        expect(batches.flatMap(({ files }) => files).sort()).toEqual(
            [...php, ...ts].map(({ path }) => path).sort(),
        );
    });

    it('ferme un lot à 15 fichiers', () => {
        const files = Array.from({ length: 16 }, (_, index) =>
            file(`app/${index + 1}`, 1),
        );

        expect(
            planBatches(files, [
                { rule: 'PHP', files: files.map(({ path }) => path) },
            ]).map((batch) => batch.files.length),
        ).toEqual([15, 1]);
    });

    it('admet 800 lignes dans un lot, pas 801', () => {
        const sizes = (last: number) =>
            planBatches([file('a.php', 400), file('b.php', last)], []).length;

        expect([sizes(400), sizes(401)]).toEqual([1, 2]);
    });

    it('laisse seul un fichier de 1 200 lignes', () => {
        const files = [file('a.php'), file('big.php', 1200), file('b.php')];

        expect(
            planBatches(files, [
                { rule: 'PHP', files: ['a.php', 'big.php', 'b.php'] },
            ]).map((batch) => batch.files),
        ).toEqual([['a.php'], ['big.php'], ['b.php']]);
    });

    it('garde un fichier sans règle dans un lot', () => {
        expect(planBatches([file('Makefile')], [])).toEqual([
            { rule: '', files: ['Makefile'] },
        ]);
    });
});

describe('unreadFiles', () => {
    const report = (count: number, skipped: string[] = []): ReviewReport => ({
        files: Array.from({ length: count }, (_, index) => {
            const path = `app/${index + 1}.php`;

            return skipped.includes(path)
                ? { path, status: 'skipped', reason: 'trop long' }
                : { path, status: 'reviewed' };
        }),
        findings: [],
        impacts: [],
    });
    const forty = Array.from(
        { length: 40 },
        (_, index) => `app/${index + 1}.php`,
    );

    it('nomme le quarantième fichier quand 39 sont déclarés', () => {
        expect(unreadFiles(forty, [report(39)])).toEqual([
            { path: 'app/40.php', reason: 'absent du rapport' },
        ]);
    });

    it('compte un fichier « skipped » comme non relu', () => {
        expect(unreadFiles(forty, [report(40, ['app/7.php'])])).toEqual([
            { path: 'app/7.php', reason: 'trop long' },
        ]);
    });
});

describe('reviewReport', () => {
    const finding = (path: string, category = 'bug') => ({
        files: [{ path: 'a.php', status: 'reviewed' }],
        findings: [
            {
                path,
                start_line: 3,
                end_line: 4,
                category,
                severity: 'high',
                content: 'Division par zéro',
            },
        ],
        impacts: [],
    });

    it('refuse un problème sur un fichier hors de la liste', () => {
        const schema = reviewReport(['a.php']);

        expect(schema.safeParse(finding('a.php')).success).toBe(true);
        expect(schema.safeParse(finding('b.php')).success).toBe(false);
    });

    it('refuse une catégorie hors de la liste', () => {
        const schema = reviewReport(['a.php']);

        expect(schema.safeParse(finding('a.php', 'security')).success).toBe(
            true,
        );
        expect(schema.safeParse(finding('a.php', 'bogue')).success).toBe(false);
    });
});

describe('isBlocking', () => {
    // Design D6 d'issue-factory. Mutation nommée : tout `medium` bloquant.
    it.each([
        ['critical', 'other', true],
        ['high', 'test', true],
        ['medium', 'bug', true],
        ['medium', 'security', true],
        ['medium', 'test', false],
        ['medium', 'performance', false],
        ['low', 'bug', false],
    ] as const)(
        'un problème %s de catégorie %s bloque : %s',
        (severity, category, expected) => {
            expect(isBlocking({ severity, category })).toBe(expected);
        },
    );
});

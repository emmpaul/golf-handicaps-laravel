import { describe, expect, it } from 'vite-plus/test';
import { runChecks } from './checks.ts';
import type { CheckHost, CheckRequest } from './checks.ts';
import { planFingerprints } from './tasks-file.ts';

// Spec ai-pipeline « Contrôles entre deux sections », « Tâche laissée ouverte » et « Plan figé
// pendant l'apply », design D6.
// Mutation nommée : la raison `browser` admise sans demander si le navigateur répond.

const TASKS = `## 3. Interface

- [x] 3.1 Écrire la page.
- [ ] 3.2 Faire la passe navigateur.
`;
const DONE = TASKS.replace('[ ]', '[x]');

type World = {
    modified: string[];
    commits: { sha: string; message: string }[];
    tasks: string;
    design: string;
    directory: string;
    browser: boolean;
    failing: string;
};

function world(changes: Partial<World> = {}) {
    const state: World = {
        modified: [],
        commits: [{ sha: 'abc1234', message: 'feat(rounds): add the page' }],
        tasks: DONE,
        design: '# Design',
        directory: 'openspec/changes/virtual-match',
        browser: false,
        failing: '',
        ...changes,
    };
    const calls: string[] = [];
    const host: CheckHost = {
        modifiedFiles: async () => state.modified,
        commits: async () => state.commits,
        readPlan: async () => ({
            directory: state.directory,
            files: [
                { path: 'design.md', content: state.design },
                { path: 'tasks.md', content: state.tasks },
            ],
        }),
        isBrowserAvailable: async () => state.browser,
        make: async (...args) => {
            const command = args.join(' ');
            calls.push(command);

            return state.failing !== '' && command.startsWith(state.failing)
                ? { ok: false, output: `${command} est rouge` }
                : { ok: true, output: '' };
        },
    };

    return { host, calls };
}

const code: CheckRequest = {
    kind: 'code',
    change: 'virtual-match',
    from: 'base000',
    section: '3',
    open: [],
    approvedPlan: planFingerprints([
        { path: 'design.md', content: '# Design' },
        { path: 'tasks.md', content: TASKS },
    ]),
};
const docs: CheckRequest = {
    kind: 'docs',
    change: 'virtual-match',
    from: 'base000',
    archived: false,
};

async function check(changes: Partial<World>, request: CheckRequest = code) {
    const { host, calls } = world(changes);

    return { failure: await runChecks(host, request), calls };
}

describe('runChecks, session de code', () => {
    it('accepte une section complète, `make check` en dernier', async () => {
        expect(await check({})).toEqual({
            failure: null,
            calls: ['commitlint FROM=base000', 'check'],
        });
    });

    it('nomme un fichier non commité, sans lancer la suite', async () => {
        const { failure, calls } = await check({
            modified: ['app/Models/Round.php'],
        });

        expect(failure).toEqual({
            check: 'arbre propre',
            output: 'app/Models/Round.php',
        });
        expect(calls).toEqual([]);
    });

    it('refuse une session sans commit', async () => {
        const { failure } = await check({ commits: [] });

        expect(failure?.check).toBe('commit de la session');
    });

    it('nomme une tâche ouverte sans raison', async () => {
        const { failure, calls } = await check({ tasks: TASKS });

        expect(failure).toEqual({
            check: 'tâches de la section',
            output: 'Tâche ouverte sans raison : 3.2 Faire la passe navigateur.',
        });
        expect(calls).toEqual([]);
    });

    it('admet la raison `browser` seulement si aucun navigateur ne répond', async () => {
        const request: CheckRequest = {
            ...code,
            open: [{ task: '3.2', reason: 'browser' }],
        };

        expect((await check({ tasks: TASKS }, request)).failure).toBeNull();
        expect(
            (await check({ tasks: TASKS, browser: true }, request)).failure,
        ).toEqual({
            check: 'tâches de la section',
            output: 'Le navigateur répond, la tâche 3.2 peut se faire : make browser.',
        });
    });

    it("n'exige pas de commit quand il ne reste que des tâches ouvertes avec leur raison", async () => {
        const request: CheckRequest = {
            ...code,
            open: [{ task: '3.2', reason: 'maintainer' }],
        };

        expect(
            (await check({ tasks: TASKS, commits: [] }, request)).failure,
        ).toBeNull();
    });

    it('nomme un fichier du plan modifié, tâche récrite ou retirée comprise', async () => {
        expect((await check({ design: '# Design revu' })).failure).toEqual({
            check: 'plan figé',
            output: 'openspec/changes/virtual-match/design.md',
        });
        expect(
            (
                await check({
                    tasks: '## 3. Interface\n\n- [x] 3.1 Écrire la page.\n',
                })
            ).failure,
        ).toEqual({
            check: 'plan figé',
            output: 'openspec/changes/virtual-match/tasks.md',
        });
    });

    it("nomme le commit qui porte l'attribution d'un modèle", async () => {
        const { failure, calls } = await check({
            commits: [
                { sha: 'aaa1111', message: 'feat: a' },
                {
                    sha: 'bbb2222',
                    message:
                        'feat: b\n\nCo-Authored-By: Claude Opus <noreply@anthropic.com>',
                },
            ],
        });

        expect(failure?.check).toBe('attribution à une IA');
        expect(failure?.output).toContain('bbb2222');
        expect(failure?.output).not.toContain('aaa1111');
        expect(calls).not.toContain('check');
    });

    it.each([
        ['commitlint', 'make commitlint', ['commitlint FROM=base000']],
        ['check', 'make check', ['commitlint FROM=base000', 'check']],
    ])('rend la sortie de `make %s` en échec', async (failing, name, ran) => {
        const { failure, calls } = await check({ failing });

        expect(failure?.check).toBe(name);
        expect(failure?.output).toContain('est rouge');
        expect(calls).toEqual(ran);
    });

    it("contrôle toutes les tâches du fichier après une correction, qui n'a pas de section", async () => {
        const { failure } = await check(
            { tasks: `${TASKS}\n## 4. Fin\n\n- [ ] 4.1 Vérifier.\n` },
            {
                ...code,
                section: undefined,
                open: [{ task: '3.2', reason: 'browser' }],
            },
        );

        expect(failure?.output).toContain('4.1 Vérifier.');
    });
});

describe('runChecks, session de documentation', () => {
    it('valide OpenSpec sans lancer `make check`, même si le plan change', async () => {
        expect(
            await check({ design: '# Design revu', tasks: TASKS }, docs),
        ).toEqual({
            failure: null,
            calls: [
                'commitlint FROM=base000',
                'openspec ARGS=validate --all --strict',
            ],
        });
    });

    it.each([
        ['arbre propre', { modified: ['?? openspec/changes/x.md'] }],
        ['commit de la session', { commits: [] }],
        [
            'attribution à une IA',
            {
                commits: [
                    {
                        sha: 'aaa1111',
                        message: 'docs: a\n\nGenerated with Claude Code',
                    },
                ],
            },
        ],
        ['place du changement', { tasks: '## Domaine\n\n- [ ] 1.1 Écrire.\n' }],
        [
            'place du changement',
            { tasks: `${TASKS}\n## Suivi\n\n- [ ] Prévenir.\n` },
        ],
    ])('contrôle « %s »', async (name, changes) => {
        const { failure, calls } = await check(changes, docs);

        expect(failure?.check).toBe(name);
        expect(calls).not.toContain('openspec ARGS=validate --all --strict');
    });

    it('rend la sortie de la validation en échec', async () => {
        const { failure } = await check({ failing: 'openspec' }, docs);

        expect(failure?.check).toBe('validation OpenSpec');
    });

    it('refuse un archivage qui laisse le changement où il était', async () => {
        const archive: CheckRequest = { ...docs, archived: true };

        expect((await check({}, archive)).failure?.check).toBe(
            'place du changement',
        );
        expect(
            (
                await check(
                    {
                        directory:
                            'openspec/changes/archive/2026-12-23-virtual-match',
                    },
                    archive,
                )
            ).failure,
        ).toBeNull();
    });
});

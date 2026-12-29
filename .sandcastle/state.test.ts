import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
    linkSync,
    mkdirSync,
    mkdtempSync,
    readdirSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
    vi,
} from 'vite-plus/test';
import { acquireLock, newState, readState, writeState } from './state.ts';

// Spec ai-pipeline « Une seule exécution à la fois » et « Arrêt et reprise », design D7.
// Mutation nommée : le verrou accepté sans vérifier que le PID vit encore.

// Le vrai système de fichiers, où ces trois écritures peuvent être remplacées.
vi.mock('node:fs', async (importOriginal) => {
    const fs = await importOriginal<typeof import('node:fs')>();

    return {
        ...fs,
        linkSync: vi.fn(fs.linkSync),
        mkdirSync: vi.fn(fs.mkdirSync),
        writeFileSync: vi.fn(fs.writeFileSync),
    };
});

let directory: string;

beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), 'pipeline-state-'));
});

afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
});

describe('state', () => {
    it('relit ce qui a été écrit', () => {
        const state = {
            ...newState('virtual-match', 'feat', 'abc123'),
            approvedPlan: { 'design.md': 'f00d' },
            accepted: 'council' as const,
        };
        writeState(directory, state);

        expect(readState(directory, 'virtual-match')).toEqual(state);
    });

    // Design D5 et D7 d'issue-factory. Mutation nommée : la valeur par défaut de `decisions` retirée.
    it("garde l'issue, les décisions, la pull request et l'issue de suivi", () => {
        const state = {
            ...newState('active-tab', 'fix', 'abc123'),
            issue: 88,
            decisions: [{ question: 'Un ex æquo gagne ?', answer: 'Non' }],
            pullRequest: 'https://github.com/x/y/pull/102',
            followUp: 'https://github.com/x/y/issues/103',
        };
        writeState(directory, state);

        expect(readState(directory, 'active-tab')).toEqual(state);
    });

    it("lit une liste vide de décisions dans un état écrit avant qu'elles existent", () => {
        mkdirSync(join(directory, 'virtual-match'));
        writeFileSync(
            join(directory, 'virtual-match', 'state.json'),
            '{ "change": "virtual-match", "type": "feat", "base": "abc123" }',
        );

        expect(readState(directory, 'virtual-match')?.decisions).toEqual([]);
    });

    it("n'a pas d'état pour un changement jamais lancé", () => {
        expect(readState(directory, 'virtual-match')).toBeNull();
    });
});

describe('acquireLock', () => {
    it("refuse le verrou d'un processus vivant en nommant son changement", () => {
        acquireLock(directory, 'virtual-match', { pid: 100 });

        expect(() =>
            acquireLock(directory, 'course-page', {
                pid: 200,
                isAlive: (pid) => pid === 100,
            }),
        ).toThrow('virtual-match');
    });

    it("reprend le verrou d'un processus disparu", () => {
        acquireLock(directory, 'virtual-match', { pid: 100 });

        const lock = acquireLock(directory, 'course-page', {
            pid: 200,
            isAlive: () => false,
        });

        expect(() =>
            acquireLock(directory, 'round-recap', {
                pid: 300,
                isAlive: (pid) => pid === 200,
            }),
        ).toThrow('course-page');
        lock.release();
    });

    it('libère la place, et renomme le changement après un intake', () => {
        const lock = acquireLock(directory, 'nouvelle idée', { pid: 100 });
        lock.rename('remembered-player');

        expect(() =>
            acquireLock(directory, 'x', { pid: 200, isAlive: () => true }),
        ).toThrow('remembered-player');

        lock.release();
        expect(() =>
            acquireLock(directory, 'x', { pid: 200, isAlive: () => true }),
        ).not.toThrow();
    });

    it('reprend un verrou abîmé par un arrêt brutal', () => {
        writeFileSync(join(directory, 'lock.json'), '');

        expect(() => acquireLock(directory, 'x', { pid: 200 })).not.toThrow();
    });

    // Design D4 de harden-agent-tooling. Mutation nommée : l'`ENOENT` du renommage relancé.
    it('prend un verrou libéré pendant la vérification de son tenant', () => {
        const ending = acquireLock(directory, 'virtual-match', { pid: 100 });

        acquireLock(directory, 'course-page', {
            pid: 200,
            isAlive: () => {
                ending.release();

                return false;
            },
        });

        expect(() =>
            acquireLock(directory, 'round-recap', {
                pid: 300,
                isAlive: (pid) => pid === 200,
            }),
        ).toThrow('course-page');
        expect(readdirSync(directory)).toEqual(['lock.json']);
    });

    // Design D4 de harden-agent-tooling. Mutation nommée : `placeLock` qui rend `false` pour toute erreur.
    it('dit que le disque refuse le verrou, avec son chemin et la cause', () => {
        vi.mocked(linkSync).mockImplementationOnce(() => {
            throw Object.assign(new Error('EPERM: operation not permitted'), {
                code: 'EPERM',
            });
        });

        expect(() => acquireLock(directory, 'x', { pid: 200 })).toThrow(
            `Le verrou ${join(directory, 'lock.json')} ne peut pas être posé : EPERM`,
        );
        expect(readdirSync(directory)).toEqual([]);
    });

    // Design D4 de settle-agent-tooling. Un `chmod` n'arrêterait pas un test lancé en root.
    const refuseOnce = () => {
        throw Object.assign(new Error('EROFS: read-only file system'), {
            code: 'EROFS',
        });
    };

    // Mutation nommée : l'écriture du brouillon sortie du `try`.
    it('dit que le disque est en lecture seule quand le dossier existe', () => {
        vi.mocked(writeFileSync).mockImplementationOnce(refuseOnce);

        expect(() => acquireLock(directory, 'x', { pid: 200 })).toThrow(
            `Le verrou ${join(directory, 'lock.json')} ne peut pas être posé : EROFS`,
        );
        expect(readdirSync(directory)).toEqual([]);
    });

    // Mutation nommée : la création du dossier laissée dans `acquireLock`.
    it("dit que le disque est en lecture seule quand le dossier n'existe pas encore", () => {
        vi.mocked(mkdirSync).mockImplementationOnce(refuseOnce);

        expect(() => acquireLock(directory, 'x', { pid: 200 })).toThrow(
            `Le verrou ${join(directory, 'lock.json')} ne peut pas être posé : EROFS`,
        );
        expect(readdirSync(directory)).toEqual([]);
    });

    describe('sans doublure pour le processus', () => {
        const idle = (...args: string[]) => {
            const child = spawn(process.execPath, [
                '-e',
                'setInterval(() => {}, 1e3)',
                ...args,
            ]);
            onTestFinished(() => void child.kill('SIGKILL'));

            return child;
        };
        const take = (pid: number | undefined) => {
            acquireLock(directory, 'virtual-match', {
                pid,
                isAlive: () => false,
            });

            return () => acquireLock(directory, 'course-page', { pid: 200 });
        };

        it("refuse celui d'un pipeline vivant, et le reprend une fois terminé", async () => {
            const child = idle('.sandcastle/main.ts');
            await once(child, 'spawn');
            const retry = take(child.pid);
            expect(retry).toThrow('virtual-match');

            child.kill('SIGKILL');
            await once(child, 'exit');
            expect(retry).not.toThrow();
        });

        // Design D3 d'issue-factory. Mutation nommée : la recherche de `main.ts` seul.
        it("refuse celui d'une factory vivante", async () => {
            const child = idle('.sandcastle/factory-main.ts');
            await once(child, 'spawn');

            expect(take(child.pid)).toThrow('virtual-match');
        });

        it('reprend celui dont le PID sert à un autre programme', async () => {
            const child = idle('resources/js/factory-main.ts');
            await once(child, 'spawn');

            expect(take(child.pid)).not.toThrow();
        });
    });
});

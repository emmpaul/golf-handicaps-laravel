import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    onTestFinished,
} from 'vite-plus/test';
import { acquireLock, newState, readState, writeState } from './state.ts';

// Spec ai-pipeline « Une seule exécution à la fois » et « Arrêt et reprise », design D7.
// Mutation nommée : le verrou accepté sans vérifier que le PID vit encore.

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

        it('reprend celui dont le PID sert à un autre programme', async () => {
            const child = idle();
            await once(child, 'spawn');

            expect(take(child.pid)).not.toThrow();
        });
    });
});

import { resolve } from 'node:path';
import type { Lock } from './state.ts';
import { acquireLock } from './state.ts';

/** Ce que partagent les commandes `make pipeline` et `make factory`. */

export const ROOT = resolve(import.meta.dirname, '..');
export const RUNS = 'reports/pipeline';
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;

export const say = (text: string): void => {
    process.stdout.write(`${text}\n`);
};

/** Le signal coupé par Ctrl+C. Un second Ctrl+C ne fait rien : la restauration est en cours. */
export function listenForInterruption(message: string): AbortSignal {
    const interruption = new AbortController();
    const interrupt = (): void => {
        if (!interruption.signal.aborted) {
            interruption.abort();
            say(`\n${message}`);
        }
    };

    for (const signal of SIGNALS) {
        process.on(signal, interrupt);
    }

    // Sandcastle quitte le processus dès le premier SIGINT, avant la restauration des données. Ses
    // écouteurs sont retirés aussitôt posés : c'est l'AbortSignal qui arrête ses sessions.
    process.on('newListener', (event, listener) => {
        if (
            SIGNALS.some((signal) => signal === event) &&
            listener !== interrupt
        ) {
            queueMicrotask(() => process.removeListener(event, listener));
        }
    });

    return interruption.signal;
}

/** Prend le verrou, lance la commande et le rend. Un verrou déjà tenu sort en code 1. */
export async function runLocked(
    directory: string,
    label: string,
    run: (lock: Lock) => Promise<number>,
    onRefusal: (reason: string) => void = () => {},
): Promise<number> {
    // Un terminal fermé ou un tube coupé n'arrête pas le processus avant la restauration des données.
    for (const stream of [process.stdout, process.stderr]) {
        stream.on('error', () => {});
    }

    // Les `make` lancés d'ici ne reçoivent pas les variables de la commande `make` d'origine.
    for (const name of ['MAKEFLAGS', 'MAKEOVERRIDES', 'MFLAGS', 'MAKELEVEL']) {
        delete process.env[name];
    }

    let lock: Lock;

    try {
        lock = acquireLock(resolve(ROOT, directory), label);
    } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        say(`✗ ${reason}`);
        onRefusal(reason);

        return 1;
    }

    try {
        return await run(lock);
    } finally {
        lock.release();
    }
}

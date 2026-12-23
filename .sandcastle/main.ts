import { resolve } from 'node:path';
import { createInterface } from 'node:readline/promises';
import { createAgent } from './agent.ts';
import { createHost } from './host.ts';
import type { Terminal } from './pipeline.ts';
import { parseRequest, runPipeline, USAGE } from './pipeline.ts';
import type { Lock } from './state.ts';
import { acquireLock } from './state.ts';

const ROOT = resolve(import.meta.dirname, '..');
const RUNS = 'reports/pipeline';
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const;

// Un terminal fermé ou un tube coupé n'arrête pas le processus avant la restauration des données.
for (const stream of [process.stdout, process.stderr]) {
    stream.on('error', () => {});
}

const say = (text: string): void => {
    process.stdout.write(`${text}\n`);
};

/** Le signal coupé par Ctrl+C. Un second Ctrl+C ne fait rien : la restauration est en cours. */
function listenForInterruption(): AbortSignal {
    const interruption = new AbortController();
    const interrupt = (): void => {
        if (!interruption.signal.aborted) {
            interruption.abort();
            say(
                '\nInterruption : arrêt de la session et retour des données locales…',
            );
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

function createTerminal(signal: AbortSignal): Terminal {
    return {
        isInteractive: process.stdin.isTTY && process.stdout.isTTY,
        say,
        async ask(question, recommended) {
            const prompt = createInterface({
                input: process.stdin,
                output: process.stdout,
            });
            // Le terminal est en mode brut pendant la question : Ctrl+C n'arrive qu'ici.
            prompt.on('SIGINT', () => process.kill(process.pid, 'SIGINT'));

            try {
                return await prompt.question(
                    `\n${question}\n[Entrée : ${recommended}] `,
                    { signal },
                );
            } finally {
                prompt.close();
            }
        },
    };
}

async function main(): Promise<number> {
    const request = parseRequest({
        IDEA: process.env.PIPELINE_IDEA,
        CHANGE: process.env.PIPELINE_CHANGE,
        TYPE: process.env.PIPELINE_TYPE,
    });

    if (request === null) {
        process.stderr.write(`${USAGE}\n`);

        return 2;
    }

    // Les `make` lancés d'ici ne reçoivent pas les variables de `make pipeline`.
    for (const name of ['MAKEFLAGS', 'MAKEOVERRIDES', 'MFLAGS', 'MAKELEVEL']) {
        delete process.env[name];
    }

    let lock: Lock;

    try {
        lock = acquireLock(
            resolve(ROOT, RUNS),
            request.change ?? 'nouvelle idée',
        );
    } catch (error) {
        say(`✗ ${error instanceof Error ? error.message : String(error)}`);

        return 1;
    }

    const signal = listenForInterruption();

    try {
        return await runPipeline(request, {
            agent: createAgent(ROOT),
            host: createHost(ROOT, RUNS, lock),
            terminal: createTerminal(signal),
            signal,
        });
    } finally {
        lock.release();
    }
}

process.exit(await main());

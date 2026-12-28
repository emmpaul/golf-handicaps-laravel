import { createInterface } from 'node:readline/promises';
import { createAgent } from './agent.ts';
import {
    listenForInterruption,
    ROOT,
    runLocked,
    RUNS,
    say,
} from './command-line.ts';
import { createHost } from './host.ts';
import type { Terminal } from './pipeline.ts';
import { parseRequest, runPipeline, USAGE } from './pipeline.ts';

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

/** Sous la factory, `process.send` existe : la raison d'un arrêt y part avant la fin du processus. */
function tellFactory(reason: string): Promise<void> {
    return new Promise((done) => {
        if (process.send === undefined) {
            done();
        } else {
            process.send(reason, () => done());
        }
    });
}

async function main(): Promise<number> {
    const request = parseRequest({
        IDEA: process.env.PIPELINE_IDEA,
        CHANGE: process.env.PIPELINE_CHANGE,
        ISSUE: process.env.PIPELINE_ISSUE,
        TYPE: process.env.PIPELINE_TYPE,
    });

    if (request === null) {
        process.stderr.write(`${USAGE}\n`);

        return 2;
    }

    const { change, issue } = request;
    let reason: string | undefined;
    const onStop = (text: string): void => {
        reason = text;
    };
    const code = await runLocked(
        RUNS,
        change ?? (issue ? `issue #${issue}` : 'nouvelle idée'),
        (lock) => {
            const signal = listenForInterruption(
                'Interruption : arrêt de la session et retour des données locales…',
            );

            return runPipeline(request, {
                agent: createAgent(ROOT),
                host: createHost(ROOT, RUNS, lock),
                terminal: createTerminal(signal),
                signal,
                isUnattended: process.env.PIPELINE_UNATTENDED === '1',
                onStop,
            });
        },
        onStop,
    );

    if (reason !== undefined) {
        await tellFactory(reason);
    }

    return code;
}

process.exit(await main());

import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import {
    listenForInterruption,
    ROOT,
    runLocked,
    RUNS,
    say,
} from './command-line.ts';
import { createCommands } from './command.ts';
import type { FactoryPorts } from './factory.ts';
import { runFactory } from './factory.ts';
import { createGitHub } from './github.ts';
import { createHost } from './host.ts';
import type { Lock } from './state.ts';
import { acquireLock } from './state.ts';

const { execute, read } = createCommands(ROOT);

/**
 * Un processus neuf par issue : il charge le code et les prompts du même commit (design D1). Il a
 * le terminal, et rend la raison de son arrêt par `process.send`.
 */
function createPipelineRunner(
    signal: AbortSignal,
): FactoryPorts['runPipeline'] {
    return async ({ issue, change }) => {
        const child = spawn(process.execPath, ['.sandcastle/main.ts'], {
            cwd: ROOT,
            env: {
                ...process.env,
                PIPELINE_IDEA: '',
                PIPELINE_TYPE: '',
                PIPELINE_ISSUE: issue === undefined ? '' : String(issue),
                PIPELINE_CHANGE: change ?? '',
                PIPELINE_UNATTENDED: '1',
            },
            stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
        });
        let reason: string | undefined;
        child.on('message', (message) => {
            reason = typeof message === 'string' ? message : undefined;
        });
        // Ctrl+C atteint déjà tout le groupe ; un signal reçu par la factory seule est transmis.
        const interrupt = (): void => void child.kill('SIGTERM');
        signal.addEventListener('abort', interrupt);

        try {
            // `disconnect` arrive après le dernier message, que `exit` peut devancer.
            await Promise.all([once(child, 'exit'), once(child, 'disconnect')]);
        } finally {
            signal.removeEventListener('abort', interrupt);
        }

        return child.exitCode === 0
            ? null
            : (reason ??
                  `Le pipeline est sorti sur ${child.signalCode ?? `le code ${child.exitCode}`}.`);
    };
}

function createCheckout(lock: Lock): FactoryPorts['checkout'] {
    const host = createHost(ROOT, RUNS, lock);

    return {
        lock: (label) => acquireLock(resolve(ROOT, RUNS), label),
        modifiedFiles: () => host.modifiedFiles(),
        async detachAtMain() {
            const main = await host.fetchMain();
            await read('git', ['switch', '--detach', main]);
        },
        branchExists: (branch) => host.branchExists(branch),
        readStates: () => host.readStates(),
        writeState: (state) => host.writeState(state),
    };
}

process.exit(
    await runLocked('reports/factory', 'la file des issues', (lock) => {
        const signal = listenForInterruption(
            "Interruption : la factory s'arrête…",
        );

        return runFactory({
            github: createGitHub(ROOT),
            checkout: createCheckout(lock),
            runPipeline: createPipelineRunner(signal),
            say,
            async notify(text) {
                await execute('notify-send', ['Golf Handicaps', text]);
            },
            now: () => Date.now(),
            sleep: (milliseconds) =>
                setTimeout(milliseconds, undefined, { signal }),
            signal,
        });
    }),
);

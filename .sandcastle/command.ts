import { spawn } from 'node:child_process';

type Result = { ok: boolean; stdout: string; output: string };

/** Les commandes de l'hôte, lancées depuis `root`, toujours sans shell. */
export function createCommands(root: string) {
    function execute(
        command: string,
        args: string[],
        { input = '', ownGroup = false } = {},
    ): Promise<Result> {
        return new Promise((done) => {
            const child = spawn(command, args, {
                cwd: root,
                // Sans OCR_NO_UPDATE, ocr peut chercher une version plus récente que la nôtre.
                env: { ...process.env, OCR_NO_UPDATE: '1' },
                detached: ownGroup,
            });
            let stdout = '';
            let output = '';
            child.stdout.setEncoding('utf8').on('data', (text: string) => {
                stdout += text;
                output += text;
            });
            child.stderr.setEncoding('utf8').on('data', (text: string) => {
                output += text;
            });
            child.on('error', ({ message }) =>
                done({ ok: false, stdout, output: message }),
            );
            child.on('close', (code) =>
                done({ ok: code === 0, stdout, output }),
            );
            child.stdin.on('error', () => {});
            child.stdin.end(input);
        });
    }

    async function read(
        command: string,
        args: string[],
        input?: string,
    ): Promise<string> {
        const { ok, stdout, output } = await execute(command, args, { input });

        if (!ok) {
            throw new Error(
                `${command} ${args.slice(0, 3).join(' ')} a échoué :\n${output.trim()}`,
            );
        }

        return stdout.trim();
    }

    return { execute, read };
}

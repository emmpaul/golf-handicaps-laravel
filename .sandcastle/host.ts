import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { createBrowserProbe } from './browser.ts';
import type { Plan } from './checks.ts';
import { createCommands } from './command.ts';
import { createGitHub } from './github.ts';
import type { Host } from './pipeline.ts';
import type { Lock } from './state.ts';
import { readState, readStates, writeState } from './state.ts';

const OCR = 'node_modules/.bin/ocr';

const previewSchema = z.object({
    reviewable_files: z.array(
        z.object({
            path: z.string(),
            insertions: z.number(),
            deletions: z.number(),
        }),
    ),
});

const rulesSchema = z.object({
    groups: z.array(z.object({ rule: z.string(), files: z.array(z.string()) })),
});

const pullRequestsSchema = z.array(
    z.object({ number: z.number(), url: z.string(), isDraft: z.boolean() }),
);

/** L'hôte du pipeline : `git`, `make`, `gh` et `ocr`, toujours sans shell. */
export function createHost(root: string, runs: string, lock: Lock): Host {
    const { execute, read } = createCommands(root);
    const github = createGitHub(root);
    const git = (...args: string[]) =>
        read('git', ['-c', 'core.quotePath=false', ...args]);
    const succeeds = async (command: string, ...args: string[]) =>
        (await execute(command, args)).ok;
    const make = (...args: string[]) =>
        execute('make', ['--no-print-directory', ...args]);
    /** Dans son propre groupe, la cible n'est pas coupée par un Ctrl+C. */
    const makeInOwnGroup = (target: string) =>
        execute('make', ['--no-print-directory', target], { ownGroup: true });
    const browser = createBrowserProbe({
        make: makeInOwnGroup,
        readPid: () => {
            try {
                return readFileSync(
                    join(root, 'reports/browser/chrome.pid'),
                    'utf8',
                );
            } catch {
                return null;
            }
        },
    });
    const lines = (text: string) =>
        text.split('\n').filter((line) => line !== '');
    const ocr = async (...args: string[]): Promise<unknown> =>
        JSON.parse(
            await read(OCR, [
                'delegate',
                ...args.slice(0, 1),
                '--format',
                'json',
                ...args.slice(1),
            ]),
        );

    function findPlanDirectory(change: string): string | undefined {
        const active = `openspec/changes/${change}`;
        const archive = 'openspec/changes/archive';

        if (existsSync(join(root, active))) {
            return active;
        }

        return readdirSync(join(root, archive))
            .filter((name) => /^\d{4}-\d{2}-\d{2}-/.test(name))
            .filter((name) => name.slice(11) === change)
            .sort()
            .map((name) => `${archive}/${name}`)
            .at(-1);
    }

    return {
        make,
        restoreData: () => makeInOwnGroup('data-restore'),

        async environmentProblem() {
            if (process.env.CI === 'true') {
                return 'Le pipeline ne tourne pas en CI : il a besoin du poste du mainteneur.';
            }

            const problems = await Promise.all([
                succeeds('claude', 'auth', 'status').then(
                    (ok) =>
                        ok ||
                        "Claude Code n'est pas connecté : claude auth login.",
                ),
                succeeds('gh', 'auth', 'status').then(
                    (ok) => ok || "gh n'est pas connecté : gh auth login.",
                ),
                succeeds(
                    'vendor/bin/sail',
                    'exec',
                    '-T',
                    'laravel.test',
                    'true',
                ).then((ok) => ok || 'Sail ne répond pas : make up.'),
                succeeds(OCR, '--version').then(
                    (ok) =>
                        ok ||
                        'Open Code Review manque : vendor/bin/sail pnpm install.',
                ),
            ]);

            return problems.find((problem) => problem !== true) ?? null;
        },
        hasPendingBackup: () =>
            existsSync(join(root, 'reports/data-backup/pending')),
        isBrowserAvailable: browser.isAvailable,
        closeLeftoverBrowser: browser.closeLeftover,

        head: () => git('rev-parse', 'HEAD'),
        mergeBase: () => git('merge-base', 'origin/main', 'HEAD'),
        currentBranch: () => git('branch', '--show-current'),
        branchExists: (branch) =>
            succeeds(
                'git',
                'rev-parse',
                '--verify',
                '--quiet',
                `refs/heads/${branch}`,
            ),
        async fetchMain() {
            await git('fetch', 'origin', 'main');

            return git('rev-parse', 'origin/main');
        },
        isChangeOnMain: (change) =>
            succeeds(
                'git',
                'cat-file',
                '-e',
                `origin/main:openspec/changes/${change}/tasks.md`,
            ),
        async createBranch(branch, from) {
            await git('switch', '-c', branch, '--no-track', from);
        },
        async switchTo(branch) {
            await git('switch', branch);
        },
        modifiedFiles: async () =>
            lines(
                await git('status', '--porcelain', '--untracked-files=all'),
            ).map((line) => line.trim()),
        async commits(from) {
            const log = await git(
                'log',
                '--reverse',
                '--format=%h%x00%B%x01',
                `${from}..HEAD`,
            );

            return log
                .split('\x01')
                .map((commit) => commit.trim().split('\0'))
                .filter(([sha]) => sha !== '')
                .map(([sha, message]) => ({ sha, message }));
        },
        changedFiles: async (from) =>
            lines(
                await git('diff', '--name-only', '--no-renames', from, 'HEAD'),
            ),

        async readPlan(change): Promise<Plan | null> {
            const directory = findPlanDirectory(change);

            if (directory === undefined) {
                return null;
            }

            return {
                directory,
                files: readdirSync(join(root, directory), {
                    recursive: true,
                    encoding: 'utf8',
                })
                    .filter((path) => path.endsWith('.md'))
                    .sort()
                    .map((path) => ({
                        path,
                        content: readFileSync(
                            join(root, directory, path),
                            'utf8',
                        ),
                    })),
            };
        },

        async reviewFiles(base) {
            const preview = previewSchema.parse(
                await ocr('preview', '--from', base),
            );

            return preview.reviewable_files.map(
                ({ path, insertions, deletions }) => ({
                    path,
                    lines: insertions + deletions,
                }),
            );
        },
        reviewRules: async (base, paths) =>
            rulesSchema.parse(await ocr('rule', '--from', base, ...paths))
                .groups,

        async publish({ branch, title, body, draft }) {
            await git('push', '--set-upstream', 'origin', branch);
            const [open] = pullRequestsSchema.parse(
                JSON.parse(
                    await read('gh', [
                        'pr',
                        'list',
                        '--head',
                        branch,
                        '--base',
                        'main',
                        '--state',
                        'open',
                        '--json',
                        'number,url,isDraft',
                    ]),
                ),
            );
            const content = ['--title', title, '--body-file', '-'];

            if (open === undefined) {
                return read(
                    'gh',
                    [
                        'pr',
                        'create',
                        '--base',
                        'main',
                        '--head',
                        branch,
                        ...content,
                        ...(draft ? ['--draft'] : []),
                    ],
                    body,
                );
            }

            const number = String(open.number);
            await read('gh', ['pr', 'edit', number, ...content], body);

            if (open.isDraft !== draft) {
                await read('gh', [
                    'pr',
                    'ready',
                    number,
                    ...(draft ? ['--undo'] : []),
                ]);
            }

            return open.url;
        },

        account: () => github.account(),
        readIssue: (number) => github.readIssue(number),
        readState: (change) => readState(join(root, runs), change),
        readStates: () => readStates(join(root, runs)),
        writeState: (state) => writeState(join(root, runs), state),
        nameRun: (change) => lock.rename(change),
        logFile(change, label) {
            const time = new Date().toISOString().replace(/[-:]|\..*/g, '');
            const file = join(runs, change, `${time}-${label}.log`);
            mkdirSync(join(root, dirname(file)), { recursive: true });

            return file;
        },
    };
}

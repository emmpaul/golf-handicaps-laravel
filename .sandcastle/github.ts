import { z } from 'zod';
import { createCommands } from './command.ts';
import type { FactoryPorts, PullRequestView, QueuedIssue } from './factory.ts';
import type { Issue } from './pipeline.ts';

const issueSchema = z.object({
    title: z.string(),
    body: z.string(),
    state: z.string(),
    url: z.string(),
    author: z.object({ login: z.string() }),
});

const queueSchema = z.array(
    z.object({
        number: z.number(),
        title: z.string(),
        author: z.object({ login: z.string() }),
    }),
);

const pullRequestSchema = z.object({
    state: z.string(),
    isDraft: z.boolean(),
    headRefOid: z.string(),
    mergeStateStatus: z.string(),
    // Un contrôle GitHub Actions, ou le statut de commit d'un outil externe.
    statusCheckRollup: z.array(
        z.union([
            z.object({ name: z.string(), conclusion: z.string() }),
            z
                .object({ context: z.string(), state: z.string() })
                .transform(({ context, state }) => ({
                    name: context,
                    conclusion: state,
                })),
        ]),
    ),
});

/** Les issues et les pull requests du dépôt, par `gh`. */
export function createGitHub(root: string) {
    const { read } = createCommands(root);
    const readJson = async (...args: string[]): Promise<unknown> =>
        JSON.parse(await read('gh', args));

    return {
        /** Le compte `gh` connecté : seul un texte dont il est l'auteur entre dans une session. */
        account: () => read('gh', ['api', 'user', '--jq', '.login']),

        async readIssue(number: number): Promise<Issue> {
            const { title, body, state, url, author } = issueSchema.parse(
                await readJson(
                    'issue',
                    'view',
                    String(number),
                    '--json',
                    'title,body,state,url,author',
                ),
            );

            // `gh issue view` répond aussi pour une pull request.
            if (!url.includes('/issues/')) {
                throw new Error(`#${number} est une pull request.`);
            }

            return {
                title,
                body,
                author: author.login,
                isOpen: state === 'OPEN',
            };
        },

        async labelledIssues(): Promise<QueuedIssue[]> {
            const issues = queueSchema.parse(
                await readJson(
                    'issue',
                    'list',
                    '--state',
                    'open',
                    '--label',
                    'factory',
                    '--limit',
                    '200',
                    '--json',
                    'number,title,author',
                ),
            );

            return issues.map(({ author, ...issue }) => ({
                ...issue,
                author: author.login,
            }));
        },

        async readPullRequest(url: string): Promise<PullRequestView> {
            const view = pullRequestSchema.parse(
                await readJson(
                    'pr',
                    'view',
                    url,
                    '--json',
                    'state,isDraft,headRefOid,mergeStateStatus,statusCheckRollup',
                ),
            );

            return {
                state: view.state,
                isDraft: view.isDraft,
                head: view.headRefOid,
                mergeState: view.mergeStateStatus,
                checks: view.statusCheckRollup,
            };
        },

        async merge(url: string, head: string): Promise<void> {
            await read('gh', [
                'pr',
                'merge',
                url,
                '--rebase',
                '--match-head-commit',
                head,
            ]);
        },

        createIssue: (title: string, body: string) =>
            read(
                'gh',
                ['issue', 'create', '--title', title, '--body-file', '-'],
                body,
            ),

        async closeIssue(number: number): Promise<void> {
            await read('gh', ['issue', 'close', String(number)]);
        },
    } satisfies FactoryPorts['github'] & Record<'readIssue', unknown>;
}

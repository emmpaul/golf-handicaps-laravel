import type { Agent, Host, Issue, PullRequest, Session } from './pipeline.ts';
import type { StepName } from './config.ts';
import type { Commit } from './checks.ts';
import type { State } from './state.ts';

/** Un dépôt, un agent et un terminal en mémoire, pour tester l'enchaînement sans rien lancer. */

export const TASKS = `# Tasks

## 1. Domaine

- [ ] 1.1 Écrire l'Action.
- [ ] 1.2 Écrire la Query.

## 2. Interface

- [ ] 2.1 Écrire la page.

## 3. Vérification

- [ ] 3.1 Faire la passe navigateur.

## Workflow follow-up

- Archiver.
`;

export const SPEC = `### Requirement: Match

#### Scenario: Ex æquo
- **WHEN** x

#### Scenario: Victoire
- **WHEN** y
`;

export type AnySession = Session<unknown>;
type Handler = (session: AnySession, nth: number) => unknown;

export type World = ReturnType<typeof createWorld>;

export function createWorld() {
    /** Ce qui s'est passé, dans l'ordre : sessions, commandes et gestes git. */
    const events: string[] = [];
    const said: string[] = [];
    const sessions: AnySession[] = [];
    const states = new Map<string, string>();
    const branches = new Set(['main']);
    const interruption = new AbortController();
    const world = {
        events,
        said,
        sessions,
        interruption,
        branch: 'main',
        branches,
        commits: [{ sha: 'c0', message: 'docs: init' }] as (Commit & {
            files: string[];
        })[],
        modified: [] as string[],
        plan: {
            directory: 'openspec/changes/virtual-match',
            files: new Map([
                ['design.md', '# Design'],
                ['specs/matches/spec.md', SPEC],
                ['tasks.md', TASKS],
            ]),
        },
        changesOnMain: ['virtual-match'],
        backup: false,
        browser: false,
        /** Une session a laissé son navigateur ouvert. */
        leftoverBrowser: false,
        environmentProblem: null as string | null,
        issues: new Map<number, Issue>(),
        /** Combien de fois de suite chaque commande échoue, par sa première partie. */
        failures: {} as Record<string, number>,
        reviewFiles: [{ path: 'app/Match.php', lines: 40 }],
        reviewError: '',
        published: [] as PullRequest[],
        interactive: true,
        answers: [] as string[],
        handlers: {} as Partial<Record<StepName, Handler>>,

        commit(message: string, ...files: string[]) {
            world.commits.push({
                sha: `c${world.commits.length}`,
                message,
                files,
            });
        },
        edit(path: string, change: (content: string) => string) {
            world.plan.files.set(
                path,
                change(world.plan.files.get(path) ?? ''),
            );
        },
        tick(section: string) {
            world.edit('tasks.md', (tasks) =>
                tasks.replaceAll(`- [ ] ${section}.`, `- [x] ${section}.`),
            );
        },
        state: (change = 'virtual-match') =>
            JSON.parse(states.get(change) ?? 'null') as State | null,
        labels: () => sessions.map(({ label }) => label),
        /** Les étapes lancées, dans l'ordre. */
        steps: () => sessions.map(({ step }) => step),
        find: (step: StepName) =>
            sessions.filter((session) => session.step === step),
    };

    const sectionOf = (session: AnySession): string =>
        /^## (\d+)/.exec(session.args.SECTION)?.[1] ?? '';
    const defaults: Record<StepName, Handler> = {
        intake: () => ({
            name: 'virtual-match',
            type: 'feat',
            summary: 'Un match',
            questions: [],
        }),
        propose: () => {
            world.commit('docs(openspec): propose virtual-match');

            return { status: 'done' };
        },
        'council-needs': () => ({ objections: [] }),
        'council-architecture': () => ({ objections: [] }),
        'council-execution': () => ({ objections: [] }),
        revise: () => {
            world.edit('design.md', (design) => `${design}\nRévisé.`);
            world.commit('docs(openspec): revise virtual-match');

            return { status: 'done' };
        },
        apply: (session) => {
            world.tick(sectionOf(session));
            world.commit(
                `feat: section ${sectionOf(session)}`,
                'app/Match.php',
            );

            return { status: 'done', open: [] };
        },
        repair: () => {
            world.commit('fix: repair');

            return { status: 'done', open: [] };
        },
        conformity: () => ({
            scenarios: ['Ex æquo', 'Victoire'].map((title) => ({
                spec: 'matches',
                title,
                status: 'proven',
                evidence: `test de « ${title} »`,
            })),
            tasks: ['1.1', '1.2', '2.1', '3.1'].map((task) => ({
                task,
                status: 'proven',
                evidence: 'commit',
            })),
        }),
        review: (session) => ({
            files: session.args.FILES.split('\n').map((path) => ({
                path,
                status: 'reviewed',
            })),
            findings: [],
            impacts: [],
        }),
        fix: () => {
            world.commit('fix: correct', 'app/Match.php');

            return { status: 'done' };
        },
        archive: () => {
            world.plan.directory =
                'openspec/changes/archive/2026-12-23-virtual-match';
            world.commit('docs(openspec): archive virtual-match');

            return { status: 'done' };
        },
        'pull-request': (session) => ({
            title: 'feat: virtual match',
            body: Object.values(session.args).join('\n'),
        }),
    };

    const agent: Agent = {
        async run<T>(session: Session<T>): Promise<T> {
            sessions.push(session);
            events.push(`session ${session.label}`);
            const handler =
                world.handlers[session.step] ?? defaults[session.step];

            return session.schema.parse(
                await handler(session, world.find(session.step).length),
            );
        },
    };

    const since = (from: string) =>
        world.commits.slice(
            world.commits.findIndex(({ sha }) => sha === from) + 1,
        );
    const head = () => world.commits[world.commits.length - 1].sha;
    const make = async (...args: string[]) => {
        const command = args[0];
        events.push(`make ${command}`);
        const left = world.failures[command] ?? 0;

        if (left > 0) {
            world.failures[command] = left - 1;

            return {
                ok: false,
                output: [
                    ...Array.from({ length: 100 }, (_, i) => `ligne ${i + 1}`),
                    `${command} est rouge`,
                ].join('\n'),
            };
        }

        if (command === 'data-save') {
            world.backup = true;
        }

        return { ok: true, output: '' };
    };

    const host: Host = {
        make,
        restoreData: async () => {
            const result = await make('data-restore');
            world.backup = !result.ok;

            return result;
        },
        environmentProblem: async () => world.environmentProblem,
        hasPendingBackup: () => world.backup,
        head: async () => head(),
        mergeBase: async () => 'main9',
        currentBranch: async () => world.branch,
        branchExists: async (branch) => branches.has(branch),
        fetchMain: async () => 'main9',
        isChangeOnMain: async (change) => world.changesOnMain.includes(change),
        createBranch: async (branch, from) => {
            branches.add(branch);
            world.branch = branch;
            world.commits = [{ sha: from, message: 'docs: main', files: [] }];
            events.push(`branche ${branch} depuis ${from}`);
        },
        switchTo: async (branch) => {
            world.branch = branch;
        },
        modifiedFiles: async () => [...world.modified],
        commits: async (from) => since(from),
        changedFiles: async (from) => [
            ...new Set(since(from).flatMap(({ files }) => files)),
        ],
        readPlan: async () => ({
            directory: world.plan.directory,
            files: [...world.plan.files].map(([path, content]) => ({
                path,
                content,
            })),
        }),
        isBrowserAvailable: async () => world.browser,
        closeLeftoverBrowser: async () => {
            world.leftoverBrowser = false;
        },
        reviewFiles: async () => {
            if (world.reviewError !== '') {
                throw new Error(world.reviewError);
            }

            return world.reviewFiles;
        },
        reviewRules: async (_base, files) => [{ rule: 'PHP', files }],
        publish: async (pullRequest) => {
            events.push('pull request');
            world.published.push(pullRequest);

            return 'https://github.com/x/y/pull/7';
        },
        account: async () => 'mainteneur',
        readIssue: async (number) => {
            const issue = world.issues.get(number);

            if (issue === undefined) {
                throw new Error('Could not resolve to an issue');
            }

            return issue;
        },
        readState: (change) => world.state(change),
        readStates: () =>
            [...states.values()].map((state) => JSON.parse(state) as State),
        writeState: (state) => {
            states.set(state.change, JSON.stringify(state));
        },
        nameRun: () => {},
        logFile: (change, label) => `reports/pipeline/${change}/${label}.log`,
    };

    const terminal = {
        get isInteractive() {
            return world.interactive;
        },
        say: (text: string) => {
            said.push(text);
        },
        ask: async (question: string) => {
            events.push(`question ${question}`);

            return world.answers.shift() ?? '';
        },
    };

    return Object.assign(world, {
        ports: { agent, host, terminal, signal: interruption.signal },
        defaults,
    });
}

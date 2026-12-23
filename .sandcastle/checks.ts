import type { OpenTask } from './reports.ts';
import { hasAiAttribution } from './reports.ts';
import type { Fingerprints, PlanFile, Task } from './tasks-file.ts';
import {
    allTasks,
    changedPlanFiles,
    openTasks,
    parseSections,
    taskId,
} from './tasks-file.ts';

export type CommandResult = { ok: boolean; output: string };

export type Commit = { sha: string; message: string };

/** Le changement OpenSpec, actif ou archivé. Les chemins des fichiers partent de son dossier. */
export type Plan = { directory: string; files: PlanFile[] };

export type CheckHost = {
    modifiedFiles(): Promise<string[]>;
    commits(from: string): Promise<Commit[]>;
    readPlan(change: string): Promise<Plan | null>;
    isBrowserAvailable(): Promise<boolean>;
    make(...args: string[]): Promise<CommandResult>;
};

type Common = {
    change: string;
    /** Le commit d'où part la session. */
    from: string;
};

export type CodeRequest = Common & {
    kind: 'code';
    /** La section de l'apply ; une correction n'en a pas et répond de tout le fichier. */
    section?: string;
    open: OpenTask[];
    approvedPlan: Fingerprints;
};

export type DocsRequest = Common & { kind: 'docs'; archived: boolean };

export type CheckRequest = CodeRequest | DocsRequest;

export type CheckFailure = { check: string; output: string };

type Check = () => Promise<CheckFailure | null>;

export function tasksOf(plan: Plan | null): string {
    return plan?.files.find(({ path }) => path === 'tasks.md')?.content ?? '';
}

export const isArchived = ({ directory }: Plan): boolean =>
    directory.startsWith('openspec/changes/archive/');

const failure = (check: string, lines: string[]): CheckFailure | null =>
    lines.length === 0 ? null : { check, output: lines.join('\n') };

async function command(
    host: CheckHost,
    check: string,
    ...args: string[]
): Promise<CheckFailure | null> {
    const { ok, output } = await host.make(...args);

    return ok ? null : { check, output };
}

async function openTasksFailure(
    host: CheckHost,
    undone: Task[],
    open: OpenTask[],
): Promise<CheckFailure | null> {
    const reasonOf = ({ id }: Task) =>
        open.find(({ task }) => taskId(task) === id)?.reason;
    const forgotten = undone.filter((task) => reasonOf(task) === undefined);
    const forBrowser = undone.filter((task) => reasonOf(task) === 'browser');
    const browserAnswers =
        forgotten.length === 0 &&
        forBrowser.length > 0 &&
        (await host.isBrowserAvailable());

    return failure('tâches de la section', [
        ...forgotten.map(({ text }) => `Tâche ouverte sans raison : ${text}`),
        ...(browserAnswers ? forBrowser : []).map(
            ({ id }) =>
                `Le navigateur répond, la tâche ${id} peut se faire : make browser.`,
        ),
    ]);
}

/** Les contrôles d'une session d'écriture, du moins cher au plus cher : le premier échec arrête. */
export async function runChecks(
    host: CheckHost,
    request: CheckRequest,
): Promise<CheckFailure | null> {
    const { change, from } = request;
    const plan = await host.readPlan(change);
    const commits = await host.commits(from);

    const cleanTree: Check = async () =>
        failure('arbre propre', await host.modifiedFiles());
    const messages: Check = async () =>
        failure(
            'attribution à une IA',
            commits
                .filter(({ message }) => hasAiAttribution(message))
                .map(
                    ({ sha }) =>
                        `Le commit ${sha} attribue le travail à une IA.`,
                ),
        );
    const commitlint: Check = () =>
        command(host, 'make commitlint', 'commitlint', `FROM=${from}`);
    const hasCommit = (isExempt: boolean): Check => {
        return async () =>
            failure(
                'commit de la session',
                commits.length > 0 || isExempt
                    ? []
                    : [`Aucun commit depuis ${from}.`],
            );
    };

    const codeChecks = ({
        section,
        open,
        approvedPlan,
    }: CodeRequest): Check[] => {
        const markdown = tasksOf(plan);
        const undone =
            section === undefined
                ? openTasks(markdown)
                : (parseSections(markdown)
                      .find(({ number }) => number === section)
                      ?.tasks.filter(({ done }) => !done) ?? []);

        return [
            cleanTree,
            // Rien à commiter quand il ne reste que des tâches ouvertes, dont la raison est contrôlée
            // juste après, ni quand une correction trouve ses problèmes déjà réglés.
            hasCommit(section === undefined || undone.length > 0),
            () => openTasksFailure(host, undone, open),
            async () =>
                failure(
                    'plan figé',
                    plan === null
                        ? [
                              `Le changement ${change} n'est plus dans openspec/changes.`,
                          ]
                        : changedPlanFiles(approvedPlan, plan.files).map(
                              (path) => `${plan.directory}/${path}`,
                          ),
                ),
            messages,
            commitlint,
            () => command(host, 'make check', 'check'),
        ];
    };

    const misplaced = (archived: boolean): string[] => {
        if (plan === null || isArchived(plan) !== archived) {
            return [
                archived
                    ? `Le changement ${change} n'est pas sous openspec/changes/archive/.`
                    : `Le changement openspec/changes/${change} n'existe pas.`,
            ];
        }

        const numbered = parseSections(tasksOf(plan)).flatMap(
            ({ tasks }) => tasks,
        ).length;

        // L'apply ne parcourt que les sections numérotées : une case ailleurs resterait ouverte.
        return numbered > 0 && numbered === allTasks(tasksOf(plan)).length
            ? []
            : [
                  `Chaque case de ${plan.directory}/tasks.md doit être dans une section « ## N. Titre ».`,
              ];
    };

    const docsChecks = ({ archived }: DocsRequest): Check[] => [
        cleanTree,
        hasCommit(false),
        async () => failure('place du changement', misplaced(archived)),
        messages,
        commitlint,
        () =>
            command(
                host,
                'validation OpenSpec',
                'openspec',
                'ARGS=validate --all --strict',
            ),
    ];

    const checks =
        request.kind === 'code' ? codeChecks(request) : docsChecks(request);

    for (const check of checks) {
        const failed = await check();

        if (failed) {
            return failed;
        }
    }

    return null;
}

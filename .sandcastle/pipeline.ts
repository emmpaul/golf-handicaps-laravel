import type { z } from 'zod';
import type { CheckHost, CheckRequest, CommandResult, Plan } from './checks.ts';
import { isArchived, runChecks, tasksOf } from './checks.ts';
import type { StepArgs, StepName } from './config.ts';
import { LIMITS } from './config.ts';
import type {
    ApplyReport,
    Blocked,
    ChangeType,
    ConformityReport,
    Gap,
    Objection,
    OpenTask,
    OutcomeReport,
} from './reports.ts';
import {
    applyReport,
    blockingObjections,
    CHANGE_NAME,
    CHANGE_TYPES,
    conformityGaps,
    conformityReport,
    councilReport,
    intakeReport,
    outcomeReport,
    pullRequestReport,
    readScenarios,
} from './reports.ts';
import type {
    ChangedFile,
    Finding,
    ReviewReport,
    RuleGroup,
    UnreadFile,
} from './review-plan.ts';
import {
    isBlocking,
    planBatches,
    reviewReport,
    unreadFiles,
} from './review-plan.ts';
import type { AcceptedStep, Decision, PendingWrite, State } from './state.ts';
import { ACCEPTED_STEPS, findIssueRun, newState, NO_COUNT } from './state.ts';
import type { Section } from './tasks-file.ts';
import {
    allTasks,
    changedPlanFiles,
    openTasks,
    parseSections,
    planFingerprints,
    taskId,
} from './tasks-file.ts';

export type Request = {
    idea?: string;
    change?: string;
    issue?: number;
    type?: ChangeType;
};

export type Issue = {
    title: string;
    body: string;
    author: string;
    isOpen: boolean;
};

export type Session<T> = {
    step: StepName;
    label: string;
    args: Record<string, string>;
    schema: z.ZodType<T>;
    log: string;
    signal: AbortSignal;
};

export type Agent = { run<T>(session: Session<T>): Promise<T> };

export type Terminal = {
    readonly isInteractive: boolean;
    say(text: string): void;
    ask(question: string, recommended: string): Promise<string>;
};

export type PullRequest = {
    branch: string;
    title: string;
    body: string;
    draft: boolean;
};

export type Host = CheckHost & {
    /** Le geste qui corrige la première précondition fausse du poste, ou null. */
    environmentProblem(): Promise<string | null>;
    hasPendingBackup(): boolean;
    restoreData(): Promise<CommandResult>;
    /** Ferme le navigateur ouvert depuis le lancement, jamais celui du mainteneur. */
    closeLeftoverBrowser: () => Promise<void>;
    head(): Promise<string>;
    /** Le commit d'`origin/main` d'où part la branche courante. */
    mergeBase(): Promise<string>;
    currentBranch(): Promise<string>;
    branchExists(branch: string): Promise<boolean>;
    /** Met `origin/main` à jour et rend son dernier commit. */
    fetchMain(): Promise<string>;
    isChangeOnMain(change: string): Promise<boolean>;
    createBranch(branch: string, from: string): Promise<void>;
    switchTo(branch: string): Promise<void>;
    changedFiles(from: string): Promise<string[]>;
    reviewFiles(base: string): Promise<ChangedFile[]>;
    reviewRules(base: string, paths: string[]): Promise<RuleGroup[]>;
    /** Pousse la branche, ouvre ou met à jour sa pull request et rend son adresse. */
    publish(pullRequest: PullRequest): Promise<string>;
    /** Le compte `gh` connecté. */
    account(): Promise<string>;
    readIssue(number: number): Promise<Issue>;
    readState(change: string): State | null;
    readStates(): State[];
    writeState(state: State): void;
    /** Donne au verrou le nom que l'intake a retenu. */
    nameRun(change: string): void;
    logFile(change: string, label: string): string;
};

export type Ports = {
    agent: Agent;
    host: Host;
    terminal: Terminal;
    /** Coupé par Ctrl+C. */
    signal: AbortSignal;
    /** Sous la factory : la réponse recommandée s'applique, personne n'est là pour répondre. */
    isUnattended?: boolean;
    /** Reçoit la raison d'un arrêt, que la factory reprend dans son message. */
    onStop?: (reason: string) => void;
};

export const USAGE = `Usage : make pipeline IDEA="<texte>"
        make pipeline ISSUE=<numéro>
        make pipeline CHANGE=<nom> [TYPE=<${CHANGE_TYPES.join('|')}>]`;

const NOTHING = 'Aucun.';
const NOTHING_STARTED = 'Aucun travail commencé.';

/** Ce que demande l'environnement, ou null si la commande est mal formée. */
export function parseRequest(
    env: Record<string, string | undefined>,
): Request | null {
    const idea = env.IDEA?.trim() ?? '';
    const change = env.CHANGE?.trim() ?? '';
    const issue = env.ISSUE?.trim() ?? '';
    const typeName = env.TYPE?.trim() ?? '';
    const type = CHANGE_TYPES.find((name) => name === typeName);

    if (typeName !== '' && type === undefined) {
        return null;
    }

    if (issue !== '') {
        return /^[1-9]\d*$/.test(issue) &&
            [idea, change, typeName].every((other) => other === '')
            ? { issue: Number(issue) }
            : null;
    }

    if (idea !== '') {
        return change === '' && type === undefined ? { idea } : null;
    }

    return CHANGE_NAME.test(change) ? { change, ...(type && { type }) } : null;
}

/** Un arrêt voulu, avec sa raison et, si ce n'est pas la reprise habituelle, la suite à faire. */
class Stop extends Error {
    readonly next: string | undefined;

    constructor(message: string, next?: string) {
        super(message);
        this.next = next;
    }
}

export const list = (lines: string[]): string =>
    lines.length === 0 ? NOTHING : lines.map((line) => `- ${line}`).join('\n');

export const describeObjection = ({ file, problem, fix }: Objection): string =>
    `${file} : ${problem} Correction proposée : ${fix}`;

const describeGap = ({ subject, evidence }: Gap): string =>
    `${subject} — ${evidence}`;

export const describeFinding = (finding: Finding): string =>
    `${finding.path}:${finding.start_line}-${finding.end_line} [${finding.severity}, ${finding.category}] ${finding.content}`;

const describeOpenTask = ({ task, reason }: OpenTask): string =>
    `${task} : ${reason === 'browser' ? 'navigateur indisponible' : 'geste du mainteneur'}`;

const describeDecision = ({ question, answer }: Decision): string =>
    `${question}\n  Réponse appliquée : ${answer}`;

const describeAnswer = ({ question, answer }: Decision): string =>
    `${question}\nRéponse : ${answer}`;

const describeProofs = ({ scenarios }: ConformityReport): string[] =>
    scenarios.map(
        ({ spec, title, status, evidence }) =>
            `${spec} : ${title} — ${status === 'unverified' ? 'non vérifié : ' : ''}${evidence}`,
    );

const lastLines = (output: string): string =>
    output.trimEnd().split('\n').slice(-LIMITS.outputLines).join('\n');

/**
 * Lance des sessions de lecture côte à côte. Si l'une échoue, les autres sont interrompues : un
 * arrêt ne laisse aucune session derrière lui.
 */
async function sideBySide<T>(
    signal: AbortSignal,
    jobs: ((signal: AbortSignal) => Promise<T>)[],
): Promise<T[]> {
    const group = new AbortController();
    const shared = AbortSignal.any([signal, group.signal]);
    const results: T[] = [];
    let next = 0;
    const workers = Array.from({ length: LIMITS.parallelReviews }, async () => {
        while (next < jobs.length && !shared.aborted) {
            const index = next++;
            results[index] = await jobs[index](shared);
        }
    });

    try {
        await Promise.all(workers);
    } catch (error) {
        group.abort();
        await Promise.allSettled(workers);

        throw error;
    }

    signal.throwIfAborted();

    return results;
}

class Run {
    /** Ce que nomme le message d'arrêt. */
    step = 'préconditions';
    log: string | undefined;
    private readonly ports: Ports;
    private current: State | undefined;
    private hasTouchedData = false;
    private isResumed = false;

    constructor(ports: Ports) {
        this.ports = ports;
    }

    get change(): string | undefined {
        return this.current?.change;
    }

    private get state(): State {
        if (this.current === undefined) {
            throw new Error("Aucun changement n'est ouvert.");
        }

        return this.current;
    }

    private save(changes: Partial<State>): void {
        this.current = { ...this.state, ...changes };
        this.ports.host.writeState(this.current);
    }

    private async accept(accepted: AcceptedStep): Promise<void> {
        this.save({ accepted, head: await this.ports.host.head() });
    }

    private hasReached(step: AcceptedStep): boolean {
        const { accepted } = this.state;

        return (
            accepted !== undefined &&
            ACCEPTED_STEPS.indexOf(accepted) >= ACCEPTED_STEPS.indexOf(step)
        );
    }

    private async plan(): Promise<Plan> {
        const plan = await this.ports.host.readPlan(this.state.change);

        if (plan === null) {
            throw new Stop(
                `Le changement « ${this.state.change} » n'est pas dans openspec/changes.`,
            );
        }

        return plan;
    }

    private async session<Step extends StepName, T>(
        step: Step,
        label: string,
        args: StepArgs<Step>,
        schema: z.ZodType<T>,
        signal: AbortSignal = this.ports.signal,
    ): Promise<T> {
        const { agent, host, terminal } = this.ports;
        signal.throwIfAborted();
        const log = host.logFile(this.change ?? 'intake', label);
        this.log = log;
        terminal.say(`▶ ${label} (${log})`);

        try {
            return await agent.run({ step, label, args, schema, log, signal });
        } catch (error) {
            // Une session coupée par l'échec d'une autre ne cache pas le journal à lire.
            if (!signal.aborted) {
                this.log = log;
            }

            throw error;
        }
    }

    private async readOnly<T>(
        label: string,
        read: () => Promise<T>,
    ): Promise<T> {
        const { host } = this.ports;
        this.step = label;
        const head = await host.head();
        const before = await host.modifiedFiles();
        const result = await read();
        const after = await host.modifiedFiles();
        const written = [
            ...after.filter((file) => !before.includes(file)),
            ...before.filter((file) => !after.includes(file)),
            ...((await host.head()) === head
                ? []
                : ['un commit', ...(await host.changedFiles(head))]),
        ];

        if (written.length > 0) {
            throw new Stop(
                `La relecture « ${label} » devait seulement lire, mais a changé : ${written.join(', ')}`,
            );
        }

        return result;
    }

    // ── Entrée ──────────────────────────────────────────────────────────────

    private async requireCleanTree(): Promise<void> {
        const modified = await this.ports.host.modifiedFiles();

        if (modified.length > 0) {
            throw new Stop(
                `L'arbre git n'est pas propre, commiter ou remiser d'abord :\n${modified.join('\n')}`,
            );
        }
    }

    async open({ idea, change, issue, type = 'feat' }: Request): Promise<void> {
        const { host } = this.ports;
        const problem = await host.environmentProblem();

        if (problem !== null) {
            throw new Stop(problem);
        }

        if (host.hasPendingBackup()) {
            throw new Stop(
                "Les données locales d'une exécution interrompue attendent : make data-restore.",
            );
        }

        if (issue !== undefined) {
            await this.openIssue(issue);
        } else if (change === undefined) {
            await this.openIdea(idea ?? '');
        } else if (!(await this.resume(change))) {
            await this.openChange(change, type);
        }
    }

    private async openChange(change: string, type: ChangeType): Promise<void> {
        const { host } = this.ports;
        await this.requireCleanTree();
        const base = await host.fetchMain();

        if (!(await host.isChangeOnMain(change))) {
            throw new Stop(
                `Le changement « ${change} » n'est pas actif sur origin/main.`,
            );
        }

        await this.createBranch(change, type, base);
        await this.accept('propose');
    }

    private async createBranch(
        change: string,
        type: ChangeType,
        base: string,
    ): Promise<void> {
        const { host } = this.ports;
        const branch = `${type}/${change}`;

        if (await host.branchExists(branch)) {
            throw new Stop(
                `La branche ${branch} existe déjà, sans exécution à reprendre : la supprimer ou la renommer.`,
            );
        }

        await host.createBranch(branch, base);
        this.current = newState(change, type, base);
    }

    /** Le dépôt est public : seul un texte du mainteneur entre dans une session (design D8). */
    private async openIssue(number: number): Promise<void> {
        const { host } = this.ports;
        const { title, body, author, isOpen } = await host.readIssue(number);

        if (!isOpen) {
            throw new Stop(`L'issue #${number} est fermée.`);
        }

        if (author !== (await host.account())) {
            throw new Stop(
                `L'issue #${number} a pour auteur « ${author} », pas le compte gh connecté.`,
            );
        }

        const started = await findIssueRun(number, host);

        if (started !== null) {
            throw new Stop(
                `L'issue #${number} est déjà commencée.`,
                `Reprendre : make pipeline CHANGE=${started.change}`,
            );
        }

        await this.openIdea(`${title}\n\n${body}`, number);
    }

    private async openIdea(idea: string, issue?: number): Promise<void> {
        const { host, terminal, isUnattended } = this.ports;
        await this.requireCleanTree();
        const { name, type, summary, questions } = await this.readOnly(
            'intake',
            () =>
                this.session('intake', 'intake', { IDEA: idea }, intakeReport),
        );
        const base = await host.fetchMain();

        if (
            (await host.isChangeOnMain(name)) ||
            (await host.branchExists(`${type}/${name}`))
        ) {
            throw new Stop(
                `Le nom « ${name} » est déjà pris par un changement ou une branche : préciser l'idée.`,
            );
        }

        terminal.say(`${type}/${name} : ${summary}`);

        if (questions.length > 0 && !isUnattended && !terminal.isInteractive) {
            throw new Stop(
                `L'idée laisse des questions ouvertes, et il n'y a pas de terminal pour y répondre :\n${list(
                    questions.map(
                        ({ question, recommended }) =>
                            `${question} (recommandé : ${recommended})`,
                    ),
                )}`,
            );
        }

        const answers: Decision[] = [];

        for (const { question, recommended } of questions) {
            const answer = isUnattended
                ? ''
                : await terminal.ask(question, recommended);
            answers.push({ question, answer: answer.trim() || recommended });
        }

        await this.createBranch(name, type, base);
        host.nameRun(name);
        this.save({
            issue,
            idea: {
                text: idea,
                answers: answers.map(describeAnswer).join('\n\n') || NOTHING,
            },
            decisions: isUnattended ? answers : [],
        });
    }

    /** Rend false quand il n'y a rien à reprendre pour ce changement. */
    private async resume(change: string): Promise<boolean> {
        const { host } = this.ports;
        const state = host.readState(change);
        const branch = `${state?.type}/${change}`;

        if (state === null || !(await host.branchExists(branch))) {
            return false;
        }

        if ((await host.currentBranch()) !== branch) {
            await this.requireCleanTree();
            await host.switchTo(branch);
        } else if (state.pending === undefined) {
            await this.requireCleanTree();
        }

        // Une reprise est une décision du mainteneur : les limites repartent de zéro.
        this.current = {
            ...state,
            base: await host.mergeBase(),
            counters: NO_COUNT,
        };
        this.isResumed = true;

        // Pendant une autre session d'écriture, un HEAD différent vient de la session elle-même.
        if (
            (state.pending === undefined || state.pending.step === 'archive') &&
            state.head !== (await host.head()) &&
            this.hasReached('conformity')
        ) {
            this.current.accepted = 'council';
        }

        return true;
    }

    // ── Enchaînement ────────────────────────────────────────────────────────

    async advance(): Promise<void> {
        const { host } = this.ports;
        const { pending } = this.state;

        if (pending?.step === 'propose' || pending?.step === 'revise') {
            await this.write(pending, true);
        } else if (!this.hasReached('propose')) {
            await this.write({ step: 'propose', from: await host.head() });
        }

        await this.recheckPlan();

        if (!this.hasReached('council')) {
            await this.council();
        }

        if (this.state.pending?.step === 'fix') {
            await this.write(this.state.pending, true);
        }

        if (this.isResumed) {
            // Après la correction, qui les admet encore : l'apply tente de nouveau les tâches ouvertes.
            this.save({ openTasks: [] });
        }

        if (this.state.pending?.step === 'apply') {
            await this.write(this.state.pending, true);
        }

        await this.apply();

        if (!this.hasReached('conformity')) {
            await this.conformity();
        }

        if (!this.hasReached('review')) {
            await this.review();
        }

        await this.archive();
        await this.pullRequest();
    }

    /** Un plan que le mainteneur a changé repasse au council ; un plan archivé est déjà livré. */
    private async recheckPlan(): Promise<void> {
        const plan = await this.plan();

        if (isArchived(plan)) {
            this.save({ approvedPlan: planFingerprints(plan.files) });
        } else if (
            changedPlanFiles(this.state.approvedPlan ?? {}, plan.files).length >
            0
        ) {
            this.save({ accepted: 'propose' });
        }
    }

    private async council(): Promise<void> {
        const { host, signal } = this.ports;

        for (;;) {
            const { directory: PLAN } = await this.plan();
            const reports = await this.readOnly('council', () =>
                sideBySide(
                    signal,
                    (
                        [
                            ['council-needs', 'council-besoin'],
                            ['council-architecture', 'council-architecture'],
                            ['council-execution', 'council-execution'],
                        ] as const
                    ).map(
                        ([step, label]) =>
                            (shared) =>
                                this.session(
                                    step,
                                    label,
                                    { PLAN },
                                    councilReport,
                                    shared,
                                ),
                    ),
                ),
            );
            const blocking = blockingObjections(reports);

            if (blocking.length === 0) {
                this.save({
                    approvedPlan: planFingerprints((await this.plan()).files),
                    minorObjections: reports.flatMap(
                        ({ objections }) => objections,
                    ),
                });
                await this.accept('council');

                return;
            }

            const problems = list(blocking.map(describeObjection));
            const { counters, pending } = this.state;

            if (counters.revisions >= LIMITS.revisions) {
                throw new Stop(
                    `Le council refuse encore après ${LIMITS.revisions} révisions :\n${problems}`,
                );
            }

            if ((await host.modifiedFiles()).length > 0) {
                throw new Stop(
                    `Le council refuse le plan modifié, et la révision a besoin d'un arbre propre. Commiter ou remiser le travail partiel, ou corriger le plan :\n${problems}`,
                );
            }

            this.save({
                counters: { ...counters, revisions: counters.revisions + 1 },
            });
            await this.write({
                step: 'revise',
                from: await host.head(),
                problems,
                after: pending,
            });
        }
    }

    private async section(number: string): Promise<Section | undefined> {
        return parseSections(tasksOf(await this.plan())).find(
            (section) => section.number === number,
        );
    }

    private async apply(): Promise<void> {
        for (const { number } of parseSections(tasksOf(await this.plan()))) {
            const isOpen = (id: string) =>
                this.state.openTasks.some(({ task }) => task === id);
            const section = await this.section(number);

            if (section?.tasks.some(({ id, done }) => !done && !isOpen(id))) {
                await this.write({
                    step: 'apply',
                    from: await this.ports.host.head(),
                    section: number,
                });
            }
        }
    }

    private async conformity(): Promise<void> {
        for (;;) {
            const plan = await this.plan();
            const tasks = allTasks(tasksOf(plan));
            const report = await this.readOnly('conformité', () =>
                this.session(
                    'conformity',
                    'conformite',
                    {
                        PLAN: plan.directory,
                        BASE: this.state.base,
                        OPEN_TASKS: this.openTaskList(),
                        DECISIONS: this.decisionList(),
                    },
                    conformityReport,
                ),
            );
            const gaps = conformityGaps(report, {
                scenarios: readScenarios(plan.files),
                checkedTasks: tasks
                    .filter(({ done }) => done)
                    .map(({ id }) => id),
                hasOpenTask: tasks.some(({ done }) => !done),
            });

            if (gaps.length === 0) {
                this.save({ proofs: describeProofs(report) });
                await this.accept('conformity');

                return;
            }

            const problems = list(gaps.map(describeGap));
            const { counters } = this.state;

            if (counters.conformity >= LIMITS.conformityFixes) {
                throw new Stop(
                    `Des écarts restent après ${LIMITS.conformityFixes} corrections :\n${problems}`,
                );
            }

            this.save({
                counters: { ...counters, conformity: counters.conformity + 1 },
            });
            await this.fix(problems);
        }
    }

    private async fix(problems: string): Promise<void> {
        const from = await this.ports.host.head();
        await this.write({ step: 'fix', from, problems });
    }

    private async readBatches(
        round: number,
        files: ChangedFile[],
        previous: Finding[],
    ): Promise<ReviewReport[]> {
        const { host, signal } = this.ports;

        if (files.length === 0) {
            return [];
        }

        const { base } = this.state;
        const { directory } = await this.plan();
        const rules = await host.reviewRules(
            base,
            files.map(({ path }) => path),
        );

        return sideBySide(
            signal,
            planBatches(files, rules).map(
                (batch, index) => (shared) =>
                    this.session(
                        'review',
                        `revue-${round}-lot-${index + 1}`,
                        {
                            PLAN: directory,
                            BASE: base,
                            FILES: batch.files.join('\n'),
                            RULES: batch.rule || NOTHING,
                            PREVIOUS: list(
                                previous
                                    .filter(({ path }) =>
                                        batch.files.includes(path),
                                    )
                                    .map(describeFinding),
                            ),
                            DECISIONS: this.decisionList(),
                        },
                        reviewReport(batch.files),
                        shared,
                    ),
            ),
        );
    }

    private async review(): Promise<void> {
        const { host } = this.ports;
        const impacts: string[] = [];
        let findings: Finding[] = [];
        let unread: UnreadFile[] = [];
        let toRead: string[] | null = null;

        for (let round = 1; ; round++) {
            const label = `revue, ronde ${round}`;
            this.step = label;
            this.log = undefined;
            const listed = await host.reviewFiles(this.state.base);
            const files = listed.filter(
                ({ path }) => toRead === null || toRead.includes(path),
            );
            const read = files.map(({ path }) => path);
            const reports = await this.readOnly(label, async () => {
                const first = await this.readBatches(round, files, findings);
                const missing = unreadFiles(read, first);
                const second = await this.readBatches(
                    round,
                    files.filter(({ path }) =>
                        missing.some((one) => one.path === path),
                    ),
                    findings,
                );

                return [...first, ...second];
            });
            const stillUnread = unreadFiles(read, reports);
            // Ce que cette ronde n'a pas relu garde ses problèmes, sauf un fichier sorti du diff.
            const isKept = (path: string) =>
                listed.some((file) => file.path === path) &&
                (!read.includes(path) ||
                    stillUnread.some((one) => one.path === path));

            findings = [
                ...findings.filter(({ path }) => isKept(path)),
                ...reports.flatMap((report) => report.findings),
            ];
            unread = [
                ...unread.filter(
                    ({ path }) => isKept(path) && !read.includes(path),
                ),
                ...stillUnread,
            ];
            impacts.push(...reports.flatMap((report) => report.impacts));
            const blocking = findings.filter(isBlocking);

            if (blocking.length === 0 || round === LIMITS.reviewRounds) {
                this.save({
                    review: {
                        blocking,
                        minor: findings.filter((one) => !isBlocking(one)),
                        impacts,
                        unread,
                    },
                });
                await this.accept('review');

                return;
            }

            const from = await host.head();
            await this.fix(list(blocking.map(describeFinding)));
            toRead = [
                ...(await host.changedFiles(from)),
                ...blocking.map(({ path }) => path),
            ];
        }
    }

    private async archive(): Promise<void> {
        const plan = await this.plan();
        const interrupted =
            this.state.pending?.step === 'archive'
                ? this.state.pending
                : undefined;

        if (openTasks(tasksOf(plan)).length > 0) {
            this.save({ pending: undefined });
        } else if (interrupted) {
            await this.write(interrupted, true);
        } else if (!isArchived(plan)) {
            const from = await this.ports.host.head();
            await this.write({ step: 'archive', from });
        }
    }

    private openTaskList(): string {
        return list(this.state.openTasks.map(describeOpenTask));
    }

    private decisionList(): string {
        return list(this.state.decisions.map(describeDecision));
    }

    /** Le script ajoute ces lignes : un oubli de la session laisserait l'issue ouverte. */
    private pullRequestBody(body: string): string {
        const { decisions, issue } = this.state;

        return [
            body,
            ...(decisions.length === 0
                ? []
                : [`## Décisions prises sans toi\n\n${this.decisionList()}`]),
            ...(issue === undefined ? [] : [`Closes #${issue}`]),
        ].join('\n\n');
    }

    private async pullRequest(): Promise<void> {
        const { host, terminal } = this.ports;
        const { base, change, type, minorObjections, proofs } = this.state;
        const { blocking, minor, impacts, unread } = this.state.review ?? {
            blocking: [],
            minor: [],
            impacts: [],
            unread: [],
        };
        const plan = await this.plan();
        const undone = openTasks(tasksOf(plan)).map(({ id }) => id);
        const mentions = [
            ...undone,
            ...[...blocking, ...minor, ...unread].map(({ path }) => path),
            ...minorObjections.map(({ file }) => file),
        ];
        const { title, body } = await this.readOnly('pull request', () =>
            this.session(
                'pull-request',
                'pull-request',
                {
                    PLAN: plan.directory,
                    BASE: base,
                    PROOFS: list(proofs),
                    OPEN_TASKS: this.openTaskList(),
                    BLOCKING: list([
                        ...blocking.map(describeFinding),
                        ...unread.map(
                            ({ path, reason }) =>
                                `${path} : fichier non relu, ${reason}`,
                        ),
                    ]),
                    MINOR: list([
                        ...minorObjections.map(describeObjection),
                        ...minor.map(describeFinding),
                        ...impacts,
                    ]),
                },
                pullRequestReport([...new Set(mentions)]),
            ),
        );
        const url = await host.publish({
            branch: `${type}/${change}`,
            title,
            body: this.pullRequestBody(body),
            draft:
                undone.length > 0 || blocking.length > 0 || unread.length > 0,
        });
        this.save({ head: await host.head(), pullRequest: url });
        terminal.say(`Pull request : ${url}`);
    }

    // ── Sessions d'écriture ─────────────────────────────────────────────────

    /** Une session d'écriture, ses contrôles et ses réparations, jusqu'à l'acceptation. */
    private async write(
        pending: PendingWrite,
        isResumed = false,
    ): Promise<void> {
        const { host, terminal } = this.ports;
        const { step, section, from } = pending;
        const label = {
            propose: 'proposition',
            revise: `revision-${this.state.counters.revisions}`,
            apply: `apply-${section}`,
            fix: 'correction',
            archive: 'archivage',
        }[step];

        if (section !== undefined && !(await this.section(section))) {
            // Le mainteneur a retiré la section interrompue : il n'y a plus rien à finir.
            this.save({ pending: undefined });

            return;
        }

        this.step = label;
        this.save({ pending });

        if (step === 'apply' || step === 'fix') {
            await this.protectData();
        }

        let decisionsLeft: number = LIMITS.decisions;
        /** Relance la même session tant que la factory peut répondre à sa question. */
        const settle = async (
            launch: (isRetry: boolean) => Promise<OutcomeReport | ApplyReport>,
        ) => {
            for (let isRetry = false; ; isRetry = true) {
                const result = await launch(isRetry);

                if (result.status === 'done') {
                    return result;
                }

                this.decide(step, result, decisionsLeft--);
            }
        };

        let report = await settle((isRetry) =>
            this.writeSession(
                pending,
                label,
                isResumed || isRetry
                    ? `Une session précédente s'est arrêtée avant la fin. Ses commits depuis ${from} et ses fichiers non commités sont en place.`
                    : NOTHING_STARTED,
            ),
        );

        for (let repairs = 0; ; repairs++) {
            const open =
                step === 'fix'
                    ? this.state.openTasks
                    : 'open' in report
                      ? report.open
                      : [];
            const failure = await runChecks(
                host,
                this.checkRequest(pending, open),
            );

            if (failure === null) {
                await this.acceptWrite(pending, open);

                return;
            }

            const output = lastLines(failure.output);
            terminal.say(`✗ ${label} : ${failure.check}`);

            if (repairs === LIMITS.repairs) {
                throw new Stop(
                    `« ${failure.check} » échoue encore après ${LIMITS.repairs} réparations :\n${output}`,
                );
            }

            report = await settle(async () =>
                this.session(
                    'repair',
                    `${label}-reparation-${repairs + 1}`,
                    {
                        PLAN: await this.planDirectory(),
                        SCOPE: await this.scope(pending),
                        CHECK: failure.check,
                        OUTPUT: output,
                        OPEN_TASKS: list(open.map(describeOpenTask)),
                        DECISIONS: this.decisionList(),
                    },
                    applyReport,
                ),
            );
        }
    }

    /** Applique la réponse recommandée sous la factory ; sinon, arrête sur la question. */
    private decide(
        step: PendingWrite['step'],
        { question, recommended }: Blocked,
        decisionsLeft: number,
    ): void {
        const { isUnattended, terminal } = this.ports;

        if (!isUnattended || recommended === null || decisionsLeft === 0) {
            throw new Stop(
                `La session demande une décision du mainteneur :\n${question}\n${
                    recommended === null
                        ? 'Aucune réponse recommandée.'
                        : `Recommandé : ${recommended}`
                }`,
            );
        }

        const decision = { question, answer: recommended };
        const { decisions, idea } = this.state;
        this.save({ decisions: [...decisions, decision] });

        // La proposition d'origine lit ses réponses dans ANSWERS, pas dans DECISIONS.
        if (step === 'propose' && idea !== undefined) {
            const answers = idea.answers === NOTHING ? [] : [idea.answers];
            this.save({
                idea: {
                    ...idea,
                    answers: [...answers, describeAnswer(decision)].join(
                        '\n\n',
                    ),
                },
            });
        }

        terminal.say(`↪ ${describeDecision(decision)}`);
    }

    /** Le dossier du changement, même si la proposition ne l'a pas encore écrit. */
    private async planDirectory(): Promise<string> {
        const { change } = this.state;
        const plan = await this.ports.host.readPlan(change);

        return plan?.directory ?? `openspec/changes/${change}`;
    }

    private async scope({
        step,
        section,
        problems,
    }: PendingWrite): Promise<string> {
        if (section !== undefined) {
            return (await this.section(section))?.text ?? '';
        }

        return (
            problems ??
            (step === 'archive'
                ? "L'archivage du changement OpenSpec."
                : 'La proposition du changement OpenSpec.')
        );
    }

    private async writeSession(
        pending: PendingWrite,
        label: string,
        PARTIAL: string,
    ): Promise<OutcomeReport | ApplyReport> {
        const { change, idea } = this.state;
        const PLAN = await this.planDirectory();
        const problems = pending.problems ?? NOTHING;
        const DECISIONS = this.decisionList();

        switch (pending.step) {
            case 'propose':
                return this.session(
                    'propose',
                    label,
                    {
                        CHANGE: change,
                        IDEA: idea?.text ?? '',
                        ANSWERS: idea?.answers ?? NOTHING,
                        PARTIAL,
                    },
                    outcomeReport,
                );
            case 'apply':
                return this.session(
                    'apply',
                    label,
                    {
                        PLAN,
                        SECTION: await this.scope(pending),
                        BROWSER: (await this.ports.host.isBrowserAvailable())
                            ? 'disponible'
                            : 'indisponible',
                        PARTIAL,
                        DECISIONS,
                    },
                    applyReport,
                );
            case 'archive':
                return this.session(
                    'archive',
                    label,
                    { CHANGE: change, PLAN, PARTIAL, DECISIONS },
                    outcomeReport,
                );
            default:
                return this.session(
                    pending.step,
                    label,
                    { PLAN, PROBLEMS: problems, PARTIAL, DECISIONS },
                    outcomeReport,
                );
        }
    }

    private checkRequest(
        { step, from, section }: PendingWrite,
        open: OpenTask[],
    ): CheckRequest {
        const { change, approvedPlan = {} } = this.state;

        return step === 'apply' || step === 'fix'
            ? {
                  kind: 'code',
                  change,
                  from,
                  section,
                  open,
                  approvedPlan,
              }
            : { kind: 'docs', change, from, archived: step === 'archive' };
    }

    private async acceptWrite(
        { step, from, section, after }: PendingWrite,
        open: OpenTask[],
    ): Promise<void> {
        const head = await this.ports.host.head();
        const changes: Partial<State> = { pending: after, head };

        if (step === 'propose' || step === 'archive') {
            changes.accepted = step;
        }

        if (section !== undefined) {
            const undone = (await this.section(section))?.tasks.filter(
                ({ done }) => !done,
            );
            changes.openTasks = [
                ...this.state.openTasks,
                ...open
                    .map(({ task, reason }) => ({ task: taskId(task), reason }))
                    .filter(({ task }) =>
                        undone?.some(({ id }) => id === task),
                    ),
            ];

            // Du code neuf n'a passé ni la conformité ni la revue d'une exécution précédente.
            if (head !== from) {
                changes.accepted = 'council';
            }
        }

        this.save(changes);
    }

    // ── Données locales ─────────────────────────────────────────────────────

    private async protectData(): Promise<void> {
        if (this.hasTouchedData) {
            return;
        }

        this.hasTouchedData = true;
        const { ok, output } = await this.ports.host.make('data-save');

        if (!ok) {
            throw new Stop(
                `La sauvegarde des données locales a échoué :\n${lastLines(output)}`,
            );
        }
    }

    /** Rend null si les données locales sont revenues, sinon ce qu'il reste à faire. */
    async restoreData(): Promise<string | null> {
        const { host } = this.ports;

        if (!this.hasTouchedData || !host.hasPendingBackup()) {
            return null;
        }

        const { ok, output } = await host.restoreData();

        return ok
            ? null
            : `Les données locales ne sont pas revenues, leur sauvegarde reste en place. Corriger, puis : make data-restore\n${lastLines(output)}`;
    }
}

/** Mène un changement jusqu'à sa pull request et rend le code de sortie de la commande. */
export async function runPipeline(
    request: Request,
    ports: Ports,
): Promise<number> {
    const run = new Run(ports);
    let reason: string | null = null;
    let next: string | undefined;
    let restoration: string | null = null;

    try {
        await run.open(request);
        await run.advance();
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        next = error instanceof Stop ? error.next : undefined;
        reason = ports.signal.aborted ? 'Interruption au clavier.' : message;
    } finally {
        restoration = await run.restoreData();
        await ports.host.closeLeftoverBrowser();
    }

    if (reason === null && restoration === null) {
        return 0;
    }

    const reasons = [reason, restoration].filter((line) => line !== null);
    ports.onStop?.(reasons.join('\n'));
    const type = run.change === undefined && request.type;
    const change = run.change ?? request.change;
    ports.terminal.say(
        [
            `✗ Arrêt à l'étape « ${run.step} »`,
            ...reasons,
            ...(run.log === undefined ? [] : [`Journal : ${run.log}`]),
            next ??
                (change === undefined
                    ? "Aucune branche n'a été créée : relancer la même commande."
                    : `Reprendre : make pipeline CHANGE=${change}${type ? ` TYPE=${type}` : ''}`),
        ].join('\n'),
    );

    return 1;
}

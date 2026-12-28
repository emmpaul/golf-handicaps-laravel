import type { Request } from './pipeline.ts';
import { describeFinding, describeObjection, list } from './pipeline.ts';
import type { Lock, State } from './state.ts';
import { findIssueRun } from './state.ts';

export type QueuedIssue = { number: number; title: string; author: string };

export type PullRequestView = {
    state: string;
    isDraft: boolean;
    /** Son dernier commit. */
    head: string;
    mergeState: string;
    checks: { name: string; conclusion: string }[];
};

export type FactoryPorts = {
    github: {
        account(): Promise<string>;
        /** Les issues ouvertes qui portent l'étiquette `factory`. */
        labelledIssues(): Promise<QueuedIssue[]>;
        readPullRequest(url: string): Promise<PullRequestView>;
        /** Fusionne par rebase, seulement si `head` est encore le dernier commit. */
        merge(url: string, head: string): Promise<void>;
        createIssue(title: string, body: string): Promise<string>;
        closeIssue(number: number): Promise<void>;
    };
    checkout: {
        /** Prend le verrou du pipeline, ou échoue pendant une exécution. */
        lock(label: string): Lock;
        modifiedFiles(): Promise<string[]>;
        /** Met `origin/main` à jour et y place le checkout, sans branche. */
        detachAtMain(): Promise<void>;
        branchExists(branch: string): Promise<boolean>;
        readStates(): State[];
        writeState(state: State): void;
    };
    /** Mène un changement dans un processus neuf ; rend la raison de l'arrêt, ou null. */
    runPipeline: (
        request: Pick<Request, 'issue' | 'change'>,
    ) => Promise<string | null>;
    say: (text: string) => void;
    notify: (text: string) => Promise<void>;
    now: () => number;
    /** Échoue dès que le signal est coupé. */
    sleep: (milliseconds: number) => Promise<void>;
    /** Coupé par Ctrl+C. */
    signal: AbortSignal;
};

const POLL_MS = 60_000;
const WAIT_LIMIT_MS = 60 * 60_000;

const RELAUNCH = 'relancer : make factory';
const RESOLVE = `régler ce point, puis ${RELAUNCH}`;

const FAILED = new Set([
    'FAILURE',
    'CANCELLED',
    'TIMED_OUT',
    'ACTION_REQUIRED',
    'STARTUP_FAILURE',
]);

/** Un arrêt voulu, avec sa raison et la suite à faire. */
class Stop extends Error {
    readonly next: string;

    constructor(message: string, next: string) {
        super(message);
        this.next = next;
    }
}

type Verdict = 'merged' | 'merge' | 'wait';

/** Le tableau de D4, dans son ordre : `CLEAN` est le verdict de GitHub sur toute la protection. */
function judge(
    { state, isDraft, head, mergeState, checks }: PullRequestView,
    url: string,
    reviewedHead: string | undefined,
): Verdict {
    if (state === 'MERGED') {
        return 'merged';
    }

    if (state === 'CLOSED') {
        throw new Stop(
            `La pull request est fermée sans fusion : ${url}`,
            `retirer l'étiquette factory ou rouvrir la pull request, puis ${RELAUNCH}`,
        );
    }

    if (isDraft) {
        throw new Stop(
            `La pull request est un brouillon, un point bloquant y reste : ${url}`,
            RESOLVE,
        );
    }

    if (head !== reviewedHead) {
        throw new Stop(
            `Le dernier commit de la pull request n'a pas été relu par le pipeline : ${url}`,
            `${RELAUNCH}, qui refait la conformité et la revue`,
        );
    }

    const failed = checks.filter(({ conclusion }) => FAILED.has(conclusion));

    if (failed.length > 0) {
        throw new Stop(
            `La CI est rouge (${failed.map(({ name }) => name).join(', ')}) : ${url}`,
            RESOLVE,
        );
    }

    if (mergeState === 'BEHIND' || mergeState === 'DIRTY') {
        throw new Stop(
            `La branche est en retard ou en conflit avec main : ${url}`,
            `mettre la pull request à jour et la fusionner à la main, puis ${RELAUNCH}`,
        );
    }

    return mergeState === 'CLEAN' && checks.length > 0 ? 'merge' : 'wait';
}

class Factory {
    /** L'issue en cours, que nomme le message d'arrêt. */
    issue: number | undefined;
    private readonly ports: FactoryPorts;
    private readonly ignored = new Set<number>();
    /** GitHub peut montrer encore ouverte une issue qui vient d'être fermée. */
    private readonly done = new Set<number>();

    constructor(ports: FactoryPorts) {
        this.ports = ports;
    }

    async run(): Promise<void> {
        const { say, signal } = this.ports;

        for (;;) {
            signal.throwIfAborted();
            this.issue = undefined;
            const next = await this.nextIssue();

            if (next === undefined) {
                const count = this.done.size;
                const summary =
                    count === 0
                        ? "File vide : aucune issue ouverte du mainteneur ne porte l'étiquette factory."
                        : `File vide : ${count} ${count === 1 ? 'issue fusionnée' : 'issues fusionnées'}.`;
                say(summary);

                if (count > 0) {
                    await this.notify(summary);
                }

                return;
            }

            this.issue = next.number;
            say(`■ Issue #${next.number} : ${next.title}`);
            await this.deliver(next.number);
            this.done.add(next.number);
        }
    }

    /** Un avis est un confort : son échec ne change rien. */
    async notify(text: string): Promise<void> {
        try {
            await this.ports.notify(text);
        } catch {
            // Le message du terminal suffit.
        }
    }

    private async nextIssue(): Promise<QueuedIssue | undefined> {
        const { github, say } = this.ports;
        const account = await github.account();
        const issues = (await github.labelledIssues()).filter(
            ({ number }) => !this.done.has(number),
        );

        for (const { number, author } of issues) {
            if (author !== account && !this.ignored.has(number)) {
                this.ignored.add(number);
                say(`Issue #${number} ignorée : son auteur est « ${author} ».`);
            }
        }

        return issues
            .filter(({ author }) => author === account)
            .sort((a, b) => a.number - b.number)
            .at(0);
    }

    /** Mène l'issue jusqu'à la fusion, en reprenant là où elle s'est arrêtée (design D2). */
    private async deliver(issue: number): Promise<void> {
        const { checkout, github } = this.ports;
        const run = await findIssueRun(issue, checkout);

        if (run === null) {
            await this.startFromMain(issue);
            await this.runPipeline({ issue });
        } else if (await this.needsPipeline(run)) {
            await this.runPipeline({ change: run.change });
        }

        const finished = await findIssueRun(issue, checkout);

        if (finished?.pullRequest === undefined) {
            throw new Stop(
                "Le pipeline s'est terminé sans pull request.",
                RESOLVE,
            );
        }

        await this.mergeWhenReady(finished, finished.pullRequest);
        // `Closes` l'a peut-être déjà fermée ; ouverte, elle reviendrait dans la file.
        await github.closeIssue(issue);
    }

    private async needsPipeline({
        head,
        pullRequest,
    }: State): Promise<boolean> {
        if (pullRequest === undefined) {
            return true;
        }

        const view = await this.ports.github.readPullRequest(pullRequest);

        if (view.state === 'MERGED') {
            throw new Stop(
                `La pull request est déjà fusionnée, mais l'issue est encore ouverte : ${pullRequest}`,
                `fermer l'issue ou retirer l'étiquette factory, puis ${RELAUNCH}`,
            );
        }

        return view.state === 'OPEN' && (view.isDraft || view.head !== head);
    }

    /** L'intake lit le checkout : il part d'`origin/main` à jour (design D3). */
    private async startFromMain(issue: number): Promise<void> {
        const { checkout } = this.ports;
        const lock = checkout.lock(`issue #${issue}`);

        try {
            const modified = await checkout.modifiedFiles();

            if (modified.length > 0) {
                throw new Stop(
                    `L'arbre git n'est pas propre :\n${modified.join('\n')}`,
                    `commiter ou remiser ces fichiers, puis ${RELAUNCH}`,
                );
            }

            await checkout.detachAtMain();
        } finally {
            lock.release();
        }
    }

    private async runPipeline(
        request: Pick<Request, 'issue' | 'change'>,
    ): Promise<void> {
        const { runPipeline, signal } = this.ports;
        signal.throwIfAborted();
        const reason = await runPipeline(request);
        signal.throwIfAborted();

        if (reason !== null) {
            throw new Stop(reason, RESOLVE);
        }
    }

    private async mergeWhenReady(run: State, url: string): Promise<void> {
        const { github, now, say, signal, sleep } = this.ports;
        const deadline = now() + WAIT_LIMIT_MS;
        say(`Attente de la CI : ${url}`);

        for (;;) {
            const verdict = judge(
                await github.readPullRequest(url),
                url,
                run.head,
            );
            signal.throwIfAborted();

            if (verdict === 'merged') {
                say(`Pull request fusionnée à la main : ${url}`);

                return;
            }

            if (verdict === 'merge') {
                await this.followUp(run, url);
                signal.throwIfAborted();
                await github.merge(url, run.head ?? '');
                say(`Pull request fusionnée : ${url}`);

                return;
            }

            if (now() >= deadline) {
                throw new Stop(
                    `La CI n'a pas fini après 60 minutes : ${url}`,
                    RESOLVE,
                );
            }

            await sleep(POLL_MS);
        }
    }

    /** L'adresse est gardée avant la fusion : une reprise ne crée pas une seconde issue. */
    private async followUp(run: State, url: string): Promise<void> {
        const { checkout, github, say } = this.ports;
        const points = [
            ...run.minorObjections.map(describeObjection),
            ...(run.review?.minor ?? []).map(describeFinding),
        ];

        if (points.length === 0 || run.followUp !== undefined) {
            return;
        }

        const pullRequest = `#${url.split('/').at(-1)}`;
        const followUp = await github.createIssue(
            `Suivi de ${pullRequest} : points mineurs`,
            `Points mineurs laissés par la pull request ${pullRequest}.\n\n${list(points)}`,
        );
        checkout.writeState({ ...run, followUp });
        say(`Issue de suivi : ${followUp}`);
    }
}

/** Traite la file jusqu'au bout ou au premier arrêt, et rend le code de sortie de la commande. */
export async function runFactory(ports: FactoryPorts): Promise<number> {
    const factory = new Factory(ports);

    try {
        await factory.run();

        return 0;
    } catch (error) {
        const place =
            factory.issue === undefined
                ? 'Factory arrêtée'
                : `Factory arrêtée à l'issue #${factory.issue}`;

        if (ports.signal.aborted) {
            ports.say(
                `✗ ${place}\nInterruption au clavier.\nSuite : ${RELAUNCH}`,
            );

            return 1;
        }

        const reason = error instanceof Error ? error.message : String(error);
        const next = error instanceof Stop ? error.next : RESOLVE;
        ports.say(`✗ ${place}\n${reason}\nSuite : ${next}`);
        await factory.notify(`${place} : ${reason.split('\n')[0]}`);

        return 1;
    }
}

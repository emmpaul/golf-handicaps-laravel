import {
    existsSync,
    linkSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
    writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import type { ChangeType, Objection, OpenTask } from './reports.ts';
import type { Finding, UnreadFile } from './review-plan.ts';
import type { Fingerprints } from './tasks-file.ts';

/** Les étapes acceptées, dans l'ordre. L'apply se lit dans `tasks.md`. */
export const ACCEPTED_STEPS = [
    'propose',
    'council',
    'conformity',
    'review',
    'archive',
] as const;

export type AcceptedStep = (typeof ACCEPTED_STEPS)[number];

/** La session d'écriture commencée et pas encore acceptée. */
export type PendingWrite = {
    step: 'propose' | 'revise' | 'apply' | 'fix' | 'archive';
    /** Le commit d'où partent les contrôles. */
    from: string;
    /** Les problèmes à corriger ou les objections, pour les étapes qui en reçoivent. */
    problems?: string;
    section?: string;
    /** La session interrompue qu'une révision du plan a fait passer devant elle. */
    after?: PendingWrite;
};

export type ReviewNotes = {
    minor: Finding[];
    blocking: Finding[];
    impacts: string[];
    unread: UnreadFile[];
};

/** Une question à laquelle la factory a répondu par la réponse recommandée. */
export type Decision = { question: string; answer: string };

export type Counters = { revisions: number; conformity: number };

export const NO_COUNT: Counters = { revisions: 0, conformity: 0 };

export type State = {
    change: string;
    type: ChangeType;
    /** Le commit d'`origin/main` d'où part la branche. */
    base: string;
    accepted?: AcceptedStep;
    /** Le dernier commit fait par le pipeline : un autre HEAD annonce un geste du mainteneur. */
    head?: string;
    /** Le plan approuvé par le council, fichier par fichier. */
    approvedPlan?: Fingerprints;
    pending?: PendingWrite;
    /** L'issue d'où part l'exécution, que la pull request ferme. */
    issue?: number;
    idea?: { text: string; answers: string };
    decisions: Decision[];
    minorObjections: Objection[];
    openTasks: OpenTask[];
    /** Ce que le contrôle de conformité a prouvé, pour la pull request. */
    proofs: string[];
    review?: ReviewNotes;
    /** L'adresse de la pull request publiée. */
    pullRequest?: string;
    /** L'adresse de l'issue de suivi, gardée avant la fusion pour ne pas en créer deux. */
    followUp?: string;
    counters: Counters;
};

export function newState(
    change: string,
    type: ChangeType,
    base: string,
): State {
    return {
        change,
        type,
        base,
        decisions: [],
        minorObjections: [],
        openTasks: [],
        proofs: [],
        counters: NO_COUNT,
    };
}

function writeAtomically(file: string, value: unknown): void {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 4)}\n`);
    renameSync(`${file}.tmp`, file);
}

const stateFile = (root: string, change: string): string =>
    join(root, change, 'state.json');

export function writeState(root: string, state: State): void {
    writeAtomically(stateFile(root, state.change), state);
}

export function readState(root: string, change: string): State | null {
    const file = stateFile(root, change);

    if (!existsSync(file)) {
        return null;
    }

    // Un état écrit avant issue-factory n'a pas de décisions.
    return {
        decisions: [],
        ...(JSON.parse(readFileSync(file, 'utf8')) as Omit<State, 'decisions'>),
    };
}

export function readStates(root: string): State[] {
    return existsSync(root)
        ? readdirSync(root)
              .map((change) => readState(root, change))
              .filter((state) => state !== null)
        : [];
}

/** L'exécution partie de cette issue, si sa branche existe encore : sans elle, tout recommence. */
export async function findIssueRun(
    issue: number,
    runs: {
        readStates(): State[];
        branchExists(branch: string): Promise<boolean>;
    },
): Promise<State | null> {
    for (const state of runs.readStates()) {
        if (
            state.issue === issue &&
            (await runs.branchExists(`${state.type}/${state.change}`))
        ) {
            return state;
        }
    }

    return null;
}

export type Lock = { rename(change: string): void; release(): void };

/** Pipeline ou factory. Un PID repris par un autre programme ne tient pas le verrou : Linux dit ce qu'il exécute. */
function isRunAlive(pid: number): boolean {
    try {
        process.kill(pid, 0);
    } catch {
        return false;
    }

    const commandLine = `/proc/${pid}/cmdline`;

    return (
        !existsSync(commandLine) ||
        /\.sandcastle\/(factory-)?main\.ts/.test(
            readFileSync(commandLine, 'utf8'),
        )
    );
}

type Holder = { pid: number; change: string };

/** Le tenant du verrou, ou null s'il n'y en a pas ou si le fichier est abîmé. */
function readHolder(file: string): Holder | null {
    try {
        return JSON.parse(readFileSync(file, 'utf8')) as Holder;
    } catch {
        return null;
    }
}

const hasCode = (error: unknown, code: string): boolean =>
    error instanceof Error && 'code' in error && error.code === code;

/**
 * Pose le verrou déjà rempli, ou rend `false` s'il est pris : `linkSync` échoue s'il existe, et
 * personne ne le lit à moitié écrit.
 */
function placeLock(file: string, holder: Holder): boolean {
    const draft = `${file}.${holder.pid}`;

    try {
        mkdirSync(dirname(file), { recursive: true });
        writeFileSync(draft, JSON.stringify(holder));
        linkSync(draft, file);

        return true;
    } catch (error) {
        if (hasCode(error, 'EEXIST')) {
            return false;
        }

        throw new Error(
            `Le verrou ${file} ne peut pas être posé : ${error instanceof Error ? error.message : String(error)}`,
            { cause: error },
        );
    } finally {
        rmSync(draft, { force: true });
    }
}

/**
 * Écarte le verrou mort de `holder` et dit si la place est libre. Le renommage ne réussit que pour
 * un seul des lancements qui voient ce verrou. Si un autre l'a déjà remplacé, c'est son verrou
 * vivant qui est déplacé : il est remis en place.
 */
function clearStaleLock(
    file: string,
    holder: Holder | null,
    pid: number,
): boolean {
    const stale = `${file}.${pid}.stale`;

    try {
        renameSync(file, stale);
    } catch (error) {
        // Le tenant vient de partir, ou un autre lancement a déjà écarté le verrou.
        if (hasCode(error, 'ENOENT')) {
            return true;
        }

        throw error;
    }

    if (readHolder(stale)?.pid !== holder?.pid) {
        renameSync(stale, file);

        return false;
    }

    rmSync(stale);

    return true;
}

export function acquireLock(
    root: string,
    change: string,
    {
        pid = process.pid,
        isAlive = isRunAlive,
    }: { pid?: number; isAlive?: (pid: number) => boolean } = {},
): Lock {
    const file = join(root, 'lock.json');

    if (!placeLock(file, { pid, change })) {
        const holder = readHolder(file);

        if (holder !== null && isAlive(holder.pid)) {
            throw new Error(
                `Une exécution tourne déjà pour « ${holder.change} » (processus ${holder.pid}).`,
            );
        }

        if (
            !clearStaleLock(file, holder, pid) ||
            !placeLock(file, { pid, change })
        ) {
            throw new Error('Une autre exécution vient de démarrer.');
        }
    }

    return {
        rename: (name) => writeAtomically(file, { pid, change: name }),
        release: () => rmSync(file, { force: true }),
    };
}

/** Une session écrit dans le dépôt, ou le lit seulement (design D4). */
export type Profile = 'write' | 'read';

export const MODEL = 'opus';
export const EFFORT = 'high';

/** Une session muette pendant ce temps échoue. */
export const IDLE_TIMEOUT_SECONDS = 30 * 60;

/** Combien de fois une sortie mal formée se redemande dans la même session. */
export const OUTPUT_RETRIES = 2;

/** La balise où chaque session rend sa sortie JSON. */
export const OUTPUT_TAG = 'report';

export const LIMITS = {
    revisions: 3,
    repairs: 2,
    conformityFixes: 3,
    reviewRounds: 3,
    /** Les questions d'une session d'écriture, réparations comprises, que la factory tranche. */
    decisions: 3,
    parallelReviews: 3,
    /** Les dernières lignes d'un contrôle en échec, données à la réparation. */
    outputLines: 80,
} as const;

/** Chaque étape a un prompt du même nom dans prompts/, qui reçoit exactement ces arguments. */
export const STEPS = {
    intake: { profile: 'read', args: ['IDEA'] },
    propose: {
        profile: 'write',
        args: ['CHANGE', 'IDEA', 'ANSWERS', 'PARTIAL'],
    },
    'council-needs': { profile: 'read', args: ['PLAN'] },
    'council-architecture': { profile: 'read', args: ['PLAN'] },
    'council-execution': { profile: 'read', args: ['PLAN'] },
    revise: {
        profile: 'write',
        args: ['PLAN', 'PROBLEMS', 'PARTIAL', 'DECISIONS'],
    },
    apply: {
        profile: 'write',
        args: ['PLAN', 'SECTION', 'BROWSER', 'PARTIAL', 'DECISIONS'],
    },
    repair: {
        profile: 'write',
        args: ['PLAN', 'SCOPE', 'CHECK', 'OUTPUT', 'OPEN_TASKS', 'DECISIONS'],
    },
    conformity: {
        profile: 'read',
        args: ['PLAN', 'BASE', 'OPEN_TASKS', 'DECISIONS'],
    },
    review: {
        profile: 'read',
        args: ['PLAN', 'BASE', 'FILES', 'RULES', 'PREVIOUS', 'DECISIONS'],
    },
    fix: {
        profile: 'write',
        args: ['PLAN', 'PROBLEMS', 'PARTIAL', 'DECISIONS'],
    },
    archive: {
        profile: 'write',
        args: ['CHANGE', 'PLAN', 'PARTIAL', 'DECISIONS'],
    },
    'pull-request': {
        profile: 'read',
        args: ['PLAN', 'BASE', 'PROOFS', 'OPEN_TASKS', 'BLOCKING', 'MINOR'],
    },
} as const satisfies Record<
    string,
    { profile: Profile; args: readonly string[] }
>;

export type StepName = keyof typeof STEPS;

export type StepArgs<Step extends StepName> = Record<
    (typeof STEPS)[Step]['args'][number],
    string
>;

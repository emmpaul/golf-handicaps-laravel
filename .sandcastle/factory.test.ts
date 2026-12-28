import { beforeEach, describe, expect, it } from 'vite-plus/test';
import type { FactoryPorts, PullRequestView, QueuedIssue } from './factory.ts';
import { runFactory } from './factory.ts';
import type { State } from './state.ts';
import { newState } from './state.ts';

// Spec issue-factory, avec de faux ports (design D1 à D4 et D7).

const MINUTE = 60_000;

type World = ReturnType<typeof createWorld>;

/** Une file, un pipeline et des pull requests en mémoire, avec une horloge qu'aucun test n'attend. */
function createWorld() {
    /** Ce qui a changé quelque chose, dans l'ordre. */
    const events: string[] = [];
    const interruption = new AbortController();
    const world = {
        events,
        said: [] as string[],
        notices: [] as string[],
        interruption,
        queue: [] as QueuedIssue[],
        states: new Map<string, State>(),
        branches: new Set<string>(),
        modified: [] as string[],
        minutes: 0,
        /** Les lectures successives de la pull request ; la dernière se répète. */
        views: [{}] as Partial<PullRequestView>[],
        /** La raison d'arrêt du pipeline, par issue. */
        failures: {} as Record<number, string>,
        beforePipeline: (_issue: number) => {},
        onSleep: () => {},
        lockError: '',
        noticeError: '',

        label(...numbers: number[]) {
            for (const number of numbers) {
                world.queue.push({
                    number,
                    title: `Issue ${number}`,
                    author: 'mainteneur',
                });
            }
        },
        /** L'état que laisse un pipeline fini pour cette issue. */
        finish(issue: number, changes: Partial<State> = {}): State {
            const state = {
                ...newState(`change-${issue}`, 'fix', 'main9'),
                issue,
                head: 'relu',
                pullRequest: `https://github.com/x/y/pull/${issue + 100}`,
                ...changes,
            };
            world.states.set(state.change, state);
            world.branches.add(`fix/change-${issue}`);

            return state;
        },
        state: (issue: number) => world.states.get(`change-${issue}`),
        last: () => world.said.at(-1) ?? '',
    };

    const ports: FactoryPorts = {
        github: {
            account: async () => 'mainteneur',
            labelledIssues: async () => [...world.queue],
            readPullRequest: async () => ({
                state: 'OPEN',
                isDraft: false,
                head: 'relu',
                mergeState: 'CLEAN',
                checks: [{ name: 'static', conclusion: 'SUCCESS' }],
                ...(world.views.length > 1
                    ? world.views.shift()
                    : world.views[0]),
            }),
            merge: async (url, head) => {
                events.push(`fusion ${url.split('/').at(-1)} à ${head}`);
            },
            createIssue: async (title, body) => {
                events.push(`issue ${title}\n${body}`);

                return 'https://github.com/x/y/issues/300';
            },
            closeIssue: async (number) => {
                world.queue = world.queue.filter(
                    (issue) => issue.number !== number,
                );
            },
        },
        checkout: {
            lock: () => {
                if (world.lockError !== '') {
                    throw new Error(world.lockError);
                }

                events.push('verrou');

                return {
                    rename: () => {},
                    release: () => void events.push('verrou rendu'),
                };
            },
            modifiedFiles: async () => world.modified,
            detachAtMain: async () => void events.push('origin/main'),
            branchExists: async (branch) => world.branches.has(branch),
            readStates: () => [...world.states.values()],
            writeState: (state) => {
                world.states.set(state.change, state);
                events.push(`état ${state.change}`);
            },
        },
        runPipeline: async ({ issue, change }) => {
            events.push(`pipeline ${issue ?? change}`);
            const number = issue ?? Number(change?.split('-')[1]);
            world.beforePipeline(number);

            if (world.failures[number] !== undefined) {
                return world.failures[number];
            }

            world.finish(number, world.states.get(`change-${number}`));

            return null;
        },
        say: (text) => void world.said.push(text),
        notify: async (text) => {
            world.notices.push(text);

            if (world.noticeError !== '') {
                throw new Error(world.noticeError);
            }
        },
        now: () => world.minutes * MINUTE,
        sleep: async (milliseconds) => {
            world.minutes += milliseconds / MINUTE;
            world.onSleep();
            interruption.signal.throwIfAborted();
        },
        signal: interruption.signal,
    };

    return Object.assign(world, { ports });
}

let world: World;

beforeEach(() => {
    world = createWorld();
});

const start = () => runFactory(world.ports);
const pipelines = () =>
    world.events.filter((event) => event.startsWith('pipeline'));
const merges = () => world.events.filter((event) => event.startsWith('fusion'));

// Mutation nommée : le tri par texte, qui met #100 avant #89.
describe('file', () => {
    it('traite les issues par numéro, chacune fusionnée avant la suivante', async () => {
        world.label(95, 100, 89, 90);

        expect(await start()).toBe(0);
        expect(
            world.events.filter((event) => /^(pipeline|fusion)/.test(event)),
        ).toEqual([
            'pipeline 89',
            'fusion 189 à relu',
            'pipeline 90',
            'fusion 190 à relu',
            'pipeline 95',
            'fusion 195 à relu',
            'pipeline 100',
            'fusion 200 à relu',
        ]);
        expect(world.notices).toEqual(['File vide : 4 issues fusionnées.']);
    });

    it("ignore l'issue d'un autre auteur en le disant une fois, et traite les autres", async () => {
        world.queue.push({ number: 80, title: 'Piège', author: 'inconnu' });
        world.label(89);

        expect(await start()).toBe(0);
        expect(pipelines()).toEqual(['pipeline 89']);
        expect(world.said.filter((text) => text.includes('#80'))).toEqual([
            'Issue #80 ignorée : son auteur est « inconnu ».',
        ]);
    });

    it('prend une issue étiquetée en cours de route', async () => {
        world.label(90);
        world.beforePipeline = (issue) => {
            if (issue === 90) {
                world.label(92);
            }
        };

        expect(await start()).toBe(0);
        expect(pipelines()).toEqual(['pipeline 90', 'pipeline 92']);
    });

    it('dit que la file est vide et sort en 0, sans rien lancer', async () => {
        expect(await start()).toBe(0);
        expect(world.last()).toContain('File vide');
        expect(world.events).toEqual([]);
        expect(world.notices).toEqual([]);
    });

    it('ne reprend pas une issue que GitHub tarde à montrer fermée', async () => {
        world.label(89);
        world.ports.github.closeIssue = async () => {};

        expect(await start()).toBe(0);
        expect(pipelines()).toEqual(['pipeline 89']);
    });
});

describe('départ à jour', () => {
    beforeEach(() => {
        world.label(90);
    });

    it('se place sur origin/main sous le verrou du pipeline, rendu avant de le lancer', async () => {
        await start();

        expect(world.events.slice(0, 4)).toEqual([
            'verrou',
            'origin/main',
            'verrou rendu',
            'pipeline 90',
        ]);
    });

    it('arrête sur un arbre modifié, en nommant le fichier, sans toucher au checkout', async () => {
        world.modified = ['M app/Models/Round.php'];

        expect(await start()).toBe(1);
        expect(world.last()).toContain('app/Models/Round.php');
        expect(world.events).toEqual(['verrou', 'verrou rendu']);
    });

    it('arrête pendant un pipeline lancé à la main, sans toucher au checkout', async () => {
        world.lockError = 'Une exécution tourne déjà pour « virtual-match »';

        expect(await start()).toBe(1);
        expect(world.last()).toContain('virtual-match');
        expect(world.events).toEqual([]);
    });
});

// Le tableau de D2, ligne par ligne ; la première est « départ à jour ».
describe('reprise', () => {
    beforeEach(() => {
        world.label(90);
    });

    it('repart de zéro quand la branche a été supprimée', async () => {
        world.finish(90);
        world.branches.clear();

        await start();
        expect(pipelines()).toEqual(['pipeline 90']);
        expect(world.events).toContain('origin/main');
    });

    it('reprend par CHANGE un pipeline arrêté avant sa pull request', async () => {
        world.finish(90, { pullRequest: undefined });
        world.ports.runPipeline = async ({ change }) => {
            world.events.push(`pipeline ${change}`);
            world.finish(90);

            return null;
        };

        expect(await start()).toBe(0);
        expect(world.events).toEqual([
            'pipeline change-90',
            'fusion 190 à relu',
        ]);
    });

    it.each([
        ['un brouillon', { isDraft: true }],
        ["un commit que le pipeline n'a pas relu", { head: 'autre' }],
    ])('repasse par le pipeline pour %s', async (_name, view) => {
        world.finish(90);
        world.views = [view, {}];

        expect(await start()).toBe(0);
        expect(world.events).toEqual([
            'pipeline change-90',
            'fusion 190 à relu',
        ]);
    });

    it('attend la même pull request sans relancer de session', async () => {
        world.finish(90);

        expect(await start()).toBe(0);
        expect(world.events).toEqual(['fusion 190 à relu']);
    });

    it.each([
        ['fermée sans fusion', 'CLOSED', "retirer l'étiquette factory"],
        ['fusionnée, issue encore ouverte', 'MERGED', "fermer l'issue"],
    ])('arrête sur une pull request %s', async (_name, state, next) => {
        world.finish(90);
        world.views = [{ state }];

        expect(await start()).toBe(1);
        expect(world.last()).toContain('#90');
        expect(world.last()).toContain(next);
        expect(world.events).toEqual([]);
    });
});

// Le tableau de D4, ligne par ligne. Mutation nommée : `UNSTABLE` accepté comme `CLEAN`.
describe('attente et fusion', () => {
    const URL = 'https://github.com/x/y/pull/190';

    beforeEach(() => {
        world.label(90);
    });

    it("passe à la suite si le mainteneur a fusionné pendant l'attente", async () => {
        world.views = [{ mergeState: 'BLOCKED' }, { state: 'MERGED' }];

        expect(await start()).toBe(0);
        expect(merges()).toEqual([]);
        expect(world.queue).toEqual([]);
    });

    it.each([
        [
            'fermée',
            { state: 'CLOSED' },
            "retirer l'étiquette factory ou rouvrir la pull request",
        ],
        ['en brouillon', { isDraft: true }, URL],
        ["dont le dernier commit n'est pas relu", { head: 'autre' }, URL],
        ...[
            'FAILURE',
            'CANCELLED',
            'TIMED_OUT',
            'ACTION_REQUIRED',
            'STARTUP_FAILURE',
        ].map((conclusion): [string, Partial<PullRequestView>, string] => [
            `dont un contrôle finit en ${conclusion}`,
            {
                mergeState: 'BLOCKED',
                checks: [
                    { name: 'static', conclusion: 'SUCCESS' },
                    { name: 'test-backend', conclusion },
                ],
            },
            'test-backend',
        ]),
        ['en retard', { mergeState: 'BEHIND' }, 'fusionner à la main'],
        ['en conflit', { mergeState: 'DIRTY' }, 'fusionner à la main'],
    ] as [string, Partial<PullRequestView>, string][])(
        'arrête sans fusionner une pull request %s',
        async (_name, view, message) => {
            world.views = [{ mergeState: 'BLOCKED' }, view];

            expect(await start()).toBe(1);
            expect(world.minutes).toBe(1);
            expect(merges()).toEqual([]);
            expect(world.last()).toContain('#90');
            expect(world.last()).toContain(message);
        },
    );

    it.each([
        ['UNKNOWN', { mergeState: 'UNKNOWN' }],
        ['BLOCKED', { mergeState: 'BLOCKED' }],
        ['UNSTABLE', { mergeState: 'UNSTABLE' }],
        ['sans aucun contrôle', { checks: [] }],
    ])('attend une minute quand GitHub répond %s', async (_name, view) => {
        world.views = [view, {}];

        expect(await start()).toBe(0);
        expect(world.minutes).toBe(1);
        expect(merges()).toEqual(['fusion 190 à relu']);
    });

    it('arrête après 60 minutes, avec son adresse', async () => {
        world.views = [{ mergeState: 'BLOCKED' }];

        expect(await start()).toBe(1);
        expect(world.minutes).toBe(60);
        expect(merges()).toEqual([]);
        expect(world.last()).toContain(URL);
    });

    it('arrête quand GitHub refuse la fusion', async () => {
        world.ports.github.merge = async () => {
            throw new Error('Head branch was modified');
        };

        expect(await start()).toBe(1);
        expect(world.last()).toContain('Head branch was modified');
    });
});

// Mutation nommée : `followUp` gardé après la fusion au lieu d'avant.
describe('suivi des points mineurs', () => {
    const minor = ['app/Match.php', 'app/Round.php'].map((path) => ({
        path,
        start_line: 3,
        end_line: 4,
        category: 'other' as const,
        severity: 'low' as const,
        content: `Nom vague dans ${path}`,
    }));
    const review = {
        minor,
        blocking: [],
        impacts: ['Un match garde sa photo.'],
        unread: [],
    };

    beforeEach(() => {
        world.label(2);
    });

    it('crée une issue de suivi et garde son adresse avant la fusion, sans les effets', async () => {
        world.finish(2, {
            review,
            minorObjections: [
                {
                    severity: 'minor',
                    file: 'design.md',
                    problem: 'Borne floue.',
                    fix: "L'écrire.",
                },
            ],
        });

        expect(await start()).toBe(0);
        expect(world.events).toEqual([
            `issue Suivi de #102 : points mineurs
Points mineurs laissés par la pull request #102.

- design.md : Borne floue. Correction proposée : L'écrire.
- app/Match.php:3-4 [low, other] Nom vague dans app/Match.php
- app/Round.php:3-4 [low, other] Nom vague dans app/Round.php`,
            'état change-2',
            'fusion 102 à relu',
        ]);
        expect(world.state(2)?.followUp).toBe(
            'https://github.com/x/y/issues/300',
        );
    });

    it("n'en crée pas sans point mineur", async () => {
        world.finish(2, { review: { ...review, minor: [] } });

        await start();
        expect(world.events).toEqual(['fusion 102 à relu']);
    });

    it("n'en crée pas une seconde à la reprise", async () => {
        world.finish(2, {
            review,
            followUp: 'https://github.com/x/y/issues/300',
        });

        await start();
        expect(world.events).toEqual(['fusion 102 à relu']);
    });
});

// Mutation nommée : la boucle qui continue après un échec.
describe('arrêts', () => {
    beforeEach(() => {
        world.label(93, 94);
        world.failures = { 93: 'Un ex æquo compte-t-il ?' };
    });

    it("ne commence pas l'issue suivante après un pipeline en échec, et avise", async () => {
        expect(await start()).toBe(1);
        expect(pipelines()).toEqual(['pipeline 93']);
        expect(world.last()).toContain('#93');
        expect(world.last()).toContain('Un ex æquo compte-t-il ?');
        expect(world.last()).toContain('make factory');
        expect(world.notices).toEqual([
            "Factory arrêtée à l'issue #93 : Un ex æquo compte-t-il ?",
        ]);
    });

    it("garde son code de sortie quand l'avis échoue", async () => {
        world.noticeError = 'notify-send: not found';
        expect(await start()).toBe(1);

        world.failures = {};
        expect(await start()).toBe(0);
    });

    it("sort sans fusionner sur Ctrl+C pendant l'attente", async () => {
        world.failures = {};
        world.views = [{ mergeState: 'BLOCKED' }, {}];
        world.onSleep = () => world.interruption.abort();

        expect(await start()).toBe(1);
        expect(merges()).toEqual([]);
        expect(world.last()).toContain('Interruption');
        expect(world.notices).toEqual([]);
    });

    it('sort après Ctrl+C pendant une session, une fois le pipeline terminé', async () => {
        world.failures = { 93: 'Interruption au clavier.' };
        world.beforePipeline = () => world.interruption.abort();

        expect(await start()).toBe(1);
        expect(pipelines()).toEqual(['pipeline 93']);
        expect(world.last()).toContain('Interruption');
    });
});

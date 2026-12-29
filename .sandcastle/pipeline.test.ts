import { beforeEach, describe, expect, it } from 'vite-plus/test';
import type { AnySession, World } from './fake-world.ts';
import { createWorld } from './fake-world.ts';
import type { Request } from './pipeline.ts';
import { parseRequest, runPipeline } from './pipeline.ts';

// Spec ai-pipeline, de l'entrée à la pull request, avec de faux ports (design D3, D5, D7).
// Mutations nommées : `<=` au lieu de `<` sur la limite de révisions ; la restauration hors du
// `finally` ; l'archivage malgré une tâche ouverte.

let world: World;

beforeEach(() => {
    world = createWorld();
});

const start = (change = 'virtual-match') =>
    runPipeline({ change }, world.ports);

const objection = (severity: 'blocking' | 'minor', problem = 'Borne') => ({
    objections: [
        { severity, file: 'design.md', problem, fix: 'Écrire la borne' },
    ],
});

const finding = (
    severity: 'critical' | 'high' | 'medium',
    path: string,
    category: 'bug' | 'test' = 'bug',
) => ({
    path,
    start_line: 3,
    end_line: 4,
    category,
    severity,
    content: `Bogue de ${path}`,
});

const paths = (session: AnySession): string[] => session.args.FILES.split('\n');

const reviewed = (
    session: AnySession,
    findings: ReturnType<typeof finding>[] = [],
) => ({
    files: paths(session).map((path) => ({ path, status: 'reviewed' })),
    findings,
    impacts: [],
});

/** La section 3 garde sa tâche ouverte, comme sur un poste sans navigateur. */
function leaveBrowserTaskOpen(): void {
    world.handlers.apply = (session, nth) =>
        session.args.SECTION.startsWith('## 3')
            ? { status: 'done', open: [{ task: '3.1', reason: 'browser' }] }
            : world.defaults.apply(session, nth);
}

function failSection(section: string): void {
    world.handlers.apply = (session, nth) => {
        if (session.args.SECTION.startsWith(`## ${section}`)) {
            return {
                status: 'blocked',
                question: 'Un ex æquo gagne-t-il ?',
                recommended: 'Non',
            };
        }

        return world.defaults.apply(session, nth);
    };
}

describe('parseRequest', () => {
    it('exige IDEA ou CHANGE, jamais les deux ni aucun', () => {
        expect(parseRequest({ IDEA: 'une idée', CHANGE: 'x' })).toBeNull();
        expect(parseRequest({ IDEA: ' ', CHANGE: '' })).toBeNull();
        expect(parseRequest({ CHANGE: 'virtual-match' })).toEqual({
            change: 'virtual-match',
        });
        expect(parseRequest({ IDEA: `l'idée "x" $(date)` })).toEqual({
            idea: `l'idée "x" $(date)`,
        });
    });

    it('prend TYPE pour un changement, parmi les types de commit', () => {
        expect(parseRequest({ CHANGE: 'x', TYPE: 'fix' })).toEqual({
            change: 'x',
            type: 'fix',
        });
        expect(parseRequest({ CHANGE: 'x', TYPE: 'feature' })).toBeNull();
        expect(parseRequest({ IDEA: 'x', TYPE: 'fix' })).toBeNull();
        expect(parseRequest({ CHANGE: '../main' })).toBeNull();
    });
});

// Spec ai-pipeline « Démarrage par une idée ou un changement », design D8 d'issue-factory.
// Mutations nommées : `ISSUE` et `CHANGE` acceptés ensemble ; l'auteur non vérifié.
describe('départ par une issue', () => {
    const body = "Garder l'onglet, `!`date`` et $(date) compris.\r\n\r\n- Fin";

    beforeEach(() => {
        world.changesOnMain = [];
        world.issues.set(88, {
            title: "Corriger l'onglet actif",
            body,
            author: 'mainteneur',
            isOpen: true,
        });
    });

    it('accepte ISSUE seul, et un numéro seulement', () => {
        expect(parseRequest({ ISSUE: '88' })).toEqual({ issue: 88 });
        expect(parseRequest({ ISSUE: '88', IDEA: 'une idée' })).toBeNull();
        expect(parseRequest({ ISSUE: '88', CHANGE: 'x' })).toBeNull();
        expect(parseRequest({ ISSUE: '88', TYPE: 'fix' })).toBeNull();

        for (const ISSUE of ['0', '-1', 'abc', '8.5', '088']) {
            expect(parseRequest({ ISSUE })).toBeNull();
        }
    });

    it("donne le titre et le corps tels quels à l'intake, et garde le numéro", async () => {
        expect(await runPipeline({ issue: 88 }, world.ports)).toBe(0);
        expect(world.find('intake')[0].args.IDEA).toBe(
            `Corriger l'onglet actif\n\n${body}`,
        );
        expect(world.state()?.issue).toBe(88);
    });

    it.each([
        [
            'fermée',
            () => {
                world.issues.get(88)!.isOpen = false;
            },
            "L'issue #88 est fermée",
        ],
        [
            'inconnue',
            () => {
                world.issues.clear();
            },
            'Could not resolve to an issue',
        ],
        [
            "d'un autre compte",
            () => {
                world.issues.get(88)!.author = 'inconnu';
            },
            'inconnu',
        ],
    ])(
        'refuse une issue %s, sans session ni branche',
        async (_name, prepare, message) => {
            prepare();

            expect(await runPipeline({ issue: 88 }, world.ports)).toBe(1);
            expect(world.said.at(-1)).toContain(message);
            expect(world.events).toEqual([]);
        },
    );

    it('refuse une issue déjà commencée, en indiquant comment la reprendre', async () => {
        world.handlers.propose = () => {
            throw new Error('Session muette');
        };
        await runPipeline({ issue: 88 }, world.ports);
        world.events.length = 0;

        expect(await runPipeline({ issue: 88 }, world.ports)).toBe(1);
        expect(world.said.at(-1)).toContain(
            'make pipeline CHANGE=virtual-match',
        );
        expect(world.events).toEqual([]);
    });

    it('recommence une issue dont la branche a été supprimée', async () => {
        world.handlers.propose = () => {
            throw new Error('Session muette');
        };
        await runPipeline({ issue: 88 }, world.ports);
        world.branches.delete('feat/virtual-match');
        world.handlers = {};

        expect(await runPipeline({ issue: 88 }, world.ports)).toBe(0);
    });
});

describe('préconditions', () => {
    it.each([
        [
            'un changement inconnu',
            () => {
                world.changesOnMain = [];
            },
            "« virtual-match » n'est pas actif sur origin/main",
        ],
        [
            'un arbre modifié',
            () => {
                world.modified = ['M app/Models/Round.php'];
            },
            'app/Models/Round.php',
        ],
        [
            'une sauvegarde en attente',
            () => {
                world.backup = true;
            },
            'make data-restore',
        ],
        [
            'un outil déconnecté',
            () => {
                world.environmentProblem = 'gh auth login';
            },
            'gh auth login',
        ],
    ])('refuse %s sans branche ni session', async (_name, prepare, message) => {
        prepare();

        expect(await start()).toBe(1);
        expect(world.said.at(-1)).toContain(message);
        expect(world.said.at(-1)).toContain(
            'make pipeline CHANGE=virtual-match',
        );
        expect(world.events).toEqual([]);
    });
});

describe('branche', () => {
    it("part d'origin/main à jour, avec le type demandé", async () => {
        await runPipeline(
            { change: 'virtual-match', type: 'fix' },
            world.ports,
        );

        expect(world.events[0]).toBe('branche fix/virtual-match depuis main9');
        expect(world.published[0].branch).toBe('fix/virtual-match');
    });

    it('refuse une branche du même nom sans exécution à reprendre', async () => {
        world.branches.add('feat/virtual-match');

        expect(await start()).toBe(1);
        expect(world.events).toEqual([]);
    });

    it("garde TYPE dans la commande affichée tant que la branche n'existe pas", async () => {
        world.environmentProblem = 'make up';
        await runPipeline(
            { change: 'virtual-match', type: 'fix' },
            world.ports,
        );

        expect(world.said.at(-1)).toContain('CHANGE=virtual-match TYPE=fix');
    });
});

describe('intake', () => {
    const questions = [
        { question: 'Un ex æquo gagne-t-il ?', recommended: 'Non' },
        { question: 'Combien de joueurs ?', recommended: 'Deux' },
    ];

    beforeEach(() => {
        world.changesOnMain = [];
        world.handlers.intake = () => ({
            name: 'virtual-match',
            type: 'fix',
            summary: 'Un match',
            questions,
        });
    });

    it('pose les questions, puis propose avec les réponses sur la branche du type retenu', async () => {
        world.answers = ['Oui', ''];

        expect(await runPipeline({ idea: 'un match' }, world.ports)).toBe(0);
        expect(world.events.slice(0, 5)).toEqual([
            'session intake',
            'question Un ex æquo gagne-t-il ?',
            'question Combien de joueurs ?',
            'branche fix/virtual-match depuis main9',
            'session proposition',
        ]);
        expect(world.find('propose')[0].args).toMatchObject({
            CHANGE: 'virtual-match',
            IDEA: 'un match',
            ANSWERS:
                'Un ex æquo gagne-t-il ?\nRéponse : Oui\n\nCombien de joueurs ?\nRéponse : Deux',
        });
    });

    it("s'arrête avec les questions quand il n'y a pas de terminal", async () => {
        world.interactive = false;

        expect(await runPipeline({ idea: 'un match' }, world.ports)).toBe(1);
        expect(world.said.join('\n')).toContain('Combien de joueurs ?');
        expect(world.events).toEqual(['session intake']);
    });

    it("propose sans question quand l'idée est claire", async () => {
        delete world.handlers.intake;

        expect(await runPipeline({ idea: 'un match' }, world.ports)).toBe(0);
        expect(world.events.slice(0, 3)).toEqual([
            'session intake',
            'branche feat/virtual-match depuis main9',
            'session proposition',
        ]);
        expect(world.find('propose')[0].args.ANSWERS).toBe('Aucun.');
    });

    it('reprend par CHANGE une proposition arrêtée sur une question', async () => {
        world.handlers.propose = () => ({
            status: 'blocked',
            question: 'Un round de 9 trous compte-t-il ?',
            recommended: null,
        });
        await runPipeline({ idea: 'un match' }, world.ports);
        delete world.handlers.propose;

        expect(await start()).toBe(0);
        expect(world.find('propose')[1].args).toMatchObject({
            IDEA: 'un match',
            PARTIAL: expect.stringContaining('main9') as string,
        });
        expect(world.steps().at(3)).toBe('council-needs');
    });

    it.each([
        [
            'un changement',
            () => {
                world.changesOnMain = ['virtual-match'];
            },
        ],
        [
            'une branche',
            () => {
                world.branches.add('fix/virtual-match');
            },
        ],
    ])(
        'refuse un nom déjà pris par %s, avant de poser les questions',
        async (_name, take) => {
            take();

            expect(await runPipeline({ idea: 'un match' }, world.ports)).toBe(
                1,
            );
            expect(world.events).toEqual(['session intake']);
        },
    );
});

describe('council', () => {
    it("commence là pour un changement existant, et l'approuve malgré une objection mineure", async () => {
        world.handlers['council-needs'] = () => objection('minor');

        expect(await start()).toBe(0);
        expect(world.steps().slice(0, 4)).toEqual([
            'council-needs',
            'council-architecture',
            'council-execution',
            'apply',
        ]);
        expect(world.branch).toBe('feat/virtual-match');
        expect(world.published[0].body).toContain('Borne');
    });

    it('révise pour une seule objection bloquante, puis relit dans trois sessions neuves', async () => {
        world.handlers['council-execution'] = (_session, nth) =>
            nth === 1
                ? objection('blocking', 'Tâche floue')
                : objection('minor');

        expect(await start()).toBe(0);
        expect(world.steps().slice(3, 8)).toEqual([
            'revise',
            'council-needs',
            'council-architecture',
            'council-execution',
            'apply',
        ]);
        expect(world.find('revise')[0].args.PROBLEMS).toContain('Tâche floue');
        expect(world.commits[1].message).toBe(
            'docs(openspec): revise virtual-match',
        );
    });

    it('arrête après la troisième révision, sans quatrième ni apply', async () => {
        world.handlers['council-needs'] = () =>
            objection('blocking', 'Règle absente');

        expect(await start()).toBe(1);
        expect(world.find('revise')).toHaveLength(3);
        expect(world.find('council-needs')).toHaveLength(4);
        expect(world.find('apply')).toEqual([]);
        expect(world.said.at(-1)).toContain('Règle absente');
    });

    it('ne tient pas un verdict illisible pour une approbation', async () => {
        world.handlers['council-needs'] = () => ({ approved: true });

        expect(await start()).toBe(1);
        expect(world.find('apply')).toEqual([]);
    });

    it('interrompt les autres relectures quand une échoue', async () => {
        world.handlers['council-needs'] = () => {
            throw new Error('Session muette');
        };
        world.handlers['council-execution'] = ({ signal }) =>
            new Promise((_done, reject) => {
                signal.addEventListener('abort', () =>
                    reject(new Error('Interrompue')),
                );
            });

        expect(await start()).toBe(1);
        expect(world.said.at(-1)).toContain('Session muette');
        expect(world.said.at(-1)).toContain('council-besoin.log');
    });

    it('arrête en nommant la relecture et le fichier quand une relecture écrit', async () => {
        world.handlers['council-needs'] = () => {
            world.modified = ['M design.md'];

            return { objections: [] };
        };

        expect(await start()).toBe(1);
        expect(world.said.at(-1)).toMatch(/council[^]*M design\.md/);
        expect(world.find('apply')).toEqual([]);
    });
});

describe('apply', () => {
    it("lance une session par section, dans l'ordre, et contrôle entre deux", async () => {
        expect(await start()).toBe(0);
        expect(
            world.events.filter((event) => /apply|make check/.test(event)),
        ).toEqual([
            'session apply-1',
            'make check',
            'session apply-2',
            'make check',
            'session apply-3',
            'make check',
        ]);
    });

    it('saute une section déjà cochée', async () => {
        world.tick('1');

        await start();
        expect(world.find('apply').map(({ label }) => label)).toEqual([
            'apply-2',
            'apply-3',
        ]);
    });

    it('répare avec la sortie du contrôle avant de passer à la section suivante', async () => {
        world.failures = { check: 1 };

        expect(await start()).toBe(0);
        expect(world.labels().slice(3, 6)).toEqual([
            'apply-1',
            'apply-1-reparation-1',
            'apply-2',
        ]);
        expect(world.find('repair')[0].args).toMatchObject({
            CHECK: 'make check',
        });
        const { OUTPUT } = world.find('repair')[0].args;
        expect(OUTPUT.split('\n')).toHaveLength(80);
        expect(OUTPUT).toMatch(/^ligne 22\n[^]*check est rouge$/);
    });

    it('arrête après deux réparations, en nommant la section et le journal', async () => {
        world.failures = { check: 99 };

        expect(await start()).toBe(1);
        expect(world.labels().slice(3)).toEqual([
            'apply-1',
            'apply-1-reparation-1',
            'apply-1-reparation-2',
        ]);
        expect(world.said.at(-1)).toContain('apply-1');
        expect(world.said.at(-1)).toContain('apply-1-reparation-2.log');
        expect(world.said.at(-1)).toContain(
            'make pipeline CHANGE=virtual-match',
        );
    });

    it("arrête tout sur la question d'une session, sans réparer", async () => {
        failSection('2');

        expect(await start()).toBe(1);
        expect(world.labels().slice(3)).toEqual(['apply-1', 'apply-2']);
        expect(world.said.at(-1)).toContain('Un ex æquo gagne-t-il ?');
        expect(world.said.at(-1)).toContain('Recommandé : Non');
    });

    it('dit à la session si un navigateur est disponible', async () => {
        world.browser = true;

        await start();
        expect(world.find('apply')[0].args.BROWSER).toBe('disponible');
    });
});

describe('données locales', () => {
    const dataEvents = () =>
        world.events.filter((event) => /data-|session apply-1$/.test(event));

    it('sauvegarde une fois avant la première session et restaure après un succès', async () => {
        await start();

        expect(dataEvents()).toEqual([
            'make data-save',
            'session apply-1',
            'make data-restore',
        ]);
    });

    it('restaure après un échec', async () => {
        world.failures = { check: 99 };
        await start();

        expect(world.events.at(-1)).toBe('make data-restore');
    });

    it('restaure après une interruption, sans réparer un contrôle coupé', async () => {
        world.handlers.apply = (session, nth) => {
            world.interruption.abort();
            world.failures = { check: 1 };

            return world.defaults.apply(session, nth);
        };

        expect(await start()).toBe(1);
        expect(world.find('repair')).toEqual([]);
        expect(world.events.at(-1)).toBe('make data-restore');
        expect(world.said.at(-1)).toContain('Interruption');
        expect(world.said.at(-1)).toContain(
            'make pipeline CHANGE=virtual-match',
        );
    });

    it('ne touche à rien quand aucune session ne travaille le code', async () => {
        world.handlers['council-needs'] = () => objection('blocking');
        await start();

        expect(dataEvents()).toEqual([]);
    });

    it('ne lance aucune session de code quand la sauvegarde échoue', async () => {
        world.failures = { 'data-save': 1 };

        expect(await start()).toBe(1);
        expect(world.find('apply')).toEqual([]);
    });

    it("sauvegarde avant une correction, même sans session d'apply", async () => {
        world.edit('tasks.md', (tasks) => tasks.replaceAll('[ ]', '[x]'));
        world.reviewFiles = [{ path: 'app/Match.php', lines: 10 }];
        world.handlers.review = (session, nth) =>
            reviewed(
                session,
                nth === 1 ? [finding('high', 'app/Match.php')] : [],
            );

        expect(await start()).toBe(0);
        expect(
            world.events.filter((event) => /data-|correction/.test(event)),
        ).toEqual([
            'make data-save',
            'session correction',
            'make data-restore',
        ]);
    });

    it('échoue et garde la sauvegarde quand la restauration échoue', async () => {
        world.failures = { 'data-restore': 1 };

        expect(await start()).toBe(1);
        expect(world.backup).toBe(true);
        expect(world.said.at(-1)).toContain('make data-restore');
    });
});

// Spec ai-pipeline « Poste du mainteneur pendant la vérification du navigateur », design D1 de
// harden-agent-tooling.
describe('navigateur laissé par une session', () => {
    /** Chaque session d'apply laisse son navigateur ouvert, puis finit comme `finish` le dit. */
    function leaveBrowserOpen(finish = world.defaults.apply): void {
        world.handlers.apply = (session, nth) => {
            world.leftoverBrowser = true;

            return finish(session, nth);
        };
    }

    // Mutation nommée : l'appel dans le `catch`.
    it('le ferme après un succès', async () => {
        leaveBrowserOpen();

        expect(await start()).toBe(0);
        expect(world.leftoverBrowser).toBe(false);
    });

    // Mutation nommée : l'appel à la fin du `try`.
    it("le ferme quand la session s'arrête sur une question", async () => {
        leaveBrowserOpen(() => ({
            status: 'blocked',
            question: 'Un ex æquo gagne-t-il ?',
            recommended: 'Non',
        }));

        expect(await start()).toBe(1);
        expect(world.leftoverBrowser).toBe(false);
    });

    // Mutation nommée : ne pas fermer quand `signal.aborted`.
    it('le ferme après un Ctrl+C', async () => {
        leaveBrowserOpen(() => {
            world.interruption.abort();

            throw new Error('Session coupée');
        });

        expect(await start()).toBe(1);
        expect(world.leftoverBrowser).toBe(false);
    });

    // Mutation nommée : fermer seulement si `restoration` vaut `null`.
    it('le ferme quand la restauration des données échoue', async () => {
        world.failures = { 'data-restore': 1 };
        leaveBrowserOpen();

        expect(await start()).toBe(1);
        expect(world.leftoverBrowser).toBe(false);
    });
});

describe('conformité', () => {
    const report = (title: string) => ({
        ...(world.defaults.conformity(world.sessions[0], 1) as object),
        scenarios: [
            {
                spec: 'matches',
                title,
                status: 'proven',
                evidence: 'test',
            },
        ],
    });

    it('corrige un scénario que le rapport oublie, puis contrôle de nouveau', async () => {
        world.handlers.conformity = (session, nth) =>
            nth === 1
                ? report('Ex æquo')
                : world.defaults.conformity(session, nth);

        expect(await start()).toBe(0);
        expect(world.find('fix')[0].args.PROBLEMS).toContain(
            'matches : Victoire',
        );
        expect(world.find('conformity')).toHaveLength(2);
    });

    it("s'arrête sans pull request après la troisième correction", async () => {
        world.handlers.conformity = () => report('Ex æquo');

        expect(await start()).toBe(1);
        expect(world.find('fix')).toHaveLength(3);
        expect(world.published).toEqual([]);
        expect(world.said.at(-1)).toContain('matches : Victoire');
    });

    it('accepte une correction sans commit : la relecture suivante décide', async () => {
        world.handlers.conformity = (session, nth) =>
            nth === 1
                ? report('Ex æquo')
                : world.defaults.conformity(session, nth);
        world.handlers.fix = () => ({ status: 'done' });

        expect(await start()).toBe(0);
        expect(world.find('repair')).toEqual([]);
    });
});

describe('revue', () => {
    const files = ['app/Match.php', 'app/Round.php', 'app/Course.php'];

    beforeEach(() => {
        world.reviewFiles = files.map((path) => ({ path, lines: 10 }));
    });

    it('ne corrige pas un test faible de gravité moyenne, et le met dans la pull request', async () => {
        world.handlers.review = (session) => ({
            ...reviewed(session, [finding('medium', 'app/Round.php', 'test')]),
            impacts: ['Un match garde sa photo.'],
        });

        expect(await start()).toBe(0);
        expect(world.find('fix')).toEqual([]);
        expect(world.published[0]).toMatchObject({ draft: false });
        expect(world.published[0].body).toContain('Bogue de app/Round.php');
        expect(world.published[0].body).toContain('Un match garde sa photo.');
    });

    it('corrige un bogue moyen, puis relit son fichier', async () => {
        world.handlers.review = (session, nth) =>
            reviewed(
                session,
                nth === 1 ? [finding('medium', 'app/Round.php')] : [],
            );

        expect(await start()).toBe(0);
        expect(world.find('fix')).toHaveLength(1);
        expect(paths(world.find('review')[1])).toContain('app/Round.php');
    });

    it('relit seulement les fichiers corrigés et ceux qui portent le problème', async () => {
        world.handlers.review = (session, nth) =>
            reviewed(
                session,
                nth === 1 ? [finding('high', 'app/Round.php')] : [],
            );

        expect(await start()).toBe(0);
        expect(world.find('review').map(paths)).toEqual([
            files,
            ['app/Match.php', 'app/Round.php'],
        ]);
        expect(world.find('review')[1].args.PREVIOUS).toContain(
            'Bogue de app/Round.php',
        );
        expect(world.published[0].draft).toBe(false);
        expect(world.published[0].body).not.toContain('Bogue');
    });

    it('ouvre un brouillon avec la liste quand un problème survit à trois rondes', async () => {
        world.handlers.review = (session) =>
            reviewed(session, [finding('critical', 'app/Match.php')]);

        expect(await start()).toBe(0);
        expect(world.find('review')).toHaveLength(3);
        expect(world.find('fix')).toHaveLength(2);
        expect(world.published[0].draft).toBe(true);
        expect(world.published[0].body).toContain('Bogue de app/Match.php');
    });

    it('relit une fois un fichier oublié', async () => {
        world.handlers.review = (session, nth) =>
            nth === 1
                ? {
                      ...reviewed(session),
                      files: reviewed(session).files.slice(0, 2),
                  }
                : reviewed(session);

        expect(await start()).toBe(0);
        expect(world.find('review').map(paths)).toEqual([
            files,
            ['app/Course.php'],
        ]);
        expect(world.published[0].draft).toBe(false);
    });

    it('nomme dans un brouillon un fichier toujours sauté', async () => {
        world.handlers.review = (session) => ({
            ...reviewed(session),
            files: paths(session).map((path) => ({
                path,
                ...(path === 'app/Course.php'
                    ? { status: 'skipped', reason: 'Fichier binaire.' }
                    : { status: 'reviewed' }),
            })),
        });

        expect(await start()).toBe(0);
        expect(world.find('review')).toHaveLength(2);
        expect(world.published[0].draft).toBe(true);
        expect(world.published[0].body).toContain(
            'app/Course.php : fichier non relu, Fichier binaire.',
        );
    });

    it("garde ce qu'une ronde partielle n'a pas relu : problème mineur et fichier sauté", async () => {
        world.handlers.review = (session, nth) =>
            nth === 1
                ? {
                      files: [
                          { path: 'app/Match.php', status: 'reviewed' },
                          { path: 'app/Round.php', status: 'reviewed' },
                          {
                              path: 'app/Course.php',
                              status: 'skipped',
                              reason: 'Illisible.',
                          },
                      ],
                      findings: [
                          finding('high', 'app/Match.php'),
                          finding('medium', 'app/Round.php', 'test'),
                      ],
                      impacts: [],
                  }
                : paths(session).includes('app/Course.php')
                  ? {
                        files: [],
                        findings: [],
                        impacts: [],
                    }
                  : reviewed(session);

        expect(await start()).toBe(0);
        expect(world.find('review').at(-1)?.args.FILES).toBe('app/Match.php');
        expect(world.published[0].draft).toBe(true);
        expect(world.published[0].body).toContain('Bogue de app/Round.php');
        expect(world.published[0].body).toContain('Illisible.');
        expect(world.published[0].body).not.toContain('Bogue de app/Match.php');
    });

    it('garde un problème bloquant tant que personne ne relit son fichier', async () => {
        world.handlers.review = (session, nth) =>
            nth === 1
                ? reviewed(session, [finding('high', 'app/Match.php')])
                : { files: [], findings: [], impacts: [] };

        expect(await start()).toBe(0);
        expect(world.published[0].draft).toBe(true);
        expect(world.published[0].body).toContain('Bogue de app/Match.php');
    });

    it('arrête quand une relecture fait un commit', async () => {
        world.handlers.review = (session) => {
            world.commit('fix: sneaky', 'app/Round.php');

            return reviewed(session);
        };

        expect(await start()).toBe(1);
        expect(world.said.at(-1)).toMatch(/revue, ronde 1[^]*app\/Round\.php/);
        expect(world.published).toEqual([]);
    });

    it("s'arrête avec le message de l'outil quand la liste est impossible à établir", async () => {
        world.reviewError = 'ocr : plage invalide';

        expect(await start()).toBe(1);
        expect(world.said.at(-1)).toContain('ocr : plage invalide');
        expect(world.said.at(-1)).toContain('revue, ronde 1');
        expect(world.said.at(-1)).not.toContain('conformite.log');
        expect(world.published).toEqual([]);
    });
});

describe('archivage et pull request', () => {
    it('archive avant une pull request prête, quand tout est coché', async () => {
        expect(await start()).toBe(0);
        expect(world.steps().slice(-2)).toEqual(['archive', 'pull-request']);
        expect(world.published).toEqual([
            expect.objectContaining({
                branch: 'feat/virtual-match',
                title: 'feat: virtual match',
                draft: false,
            }),
        ]);
        expect(world.published[0].body).toContain('test de « Ex æquo »');
        expect(world.said.join('\n')).toContain(
            'https://github.com/x/y/pull/7',
        );
    });

    // Design D7 d'issue-factory. Mutation nommée : `Closes` écrit seulement si la session l'a mis.
    it("finit le texte par les décisions et la fermeture de l'issue, et garde son adresse", async () => {
        world.changesOnMain = [];
        world.issues.set(88, {
            title: 'Match',
            body: '',
            author: 'mainteneur',
            isOpen: true,
        });
        world.handlers.intake = () => ({
            name: 'virtual-match',
            type: 'feat',
            summary: 'Un match',
            questions: [
                { question: 'Un ex æquo gagne-t-il ?', recommended: 'Non' },
                { question: 'Combien de joueurs ?', recommended: 'Deux' },
            ],
        });
        world.handlers['pull-request'] = () => ({
            title: 'feat: virtual match',
            body: '## Pourquoi\n\nUn match.',
        });

        expect(
            await runPipeline(
                { issue: 88 },
                { ...world.ports, isUnattended: true },
            ),
        ).toBe(0);
        expect(world.published[0].body).toBe(
            `## Pourquoi

Un match.

## Décisions prises sans toi

- Un ex æquo gagne-t-il ?
  Réponse appliquée : Non
- Combien de joueurs ?
  Réponse appliquée : Deux

Closes #88`,
        );
        expect(world.state()?.pullRequest).toBe(
            'https://github.com/x/y/pull/7',
        );
    });

    it('publie le texte de la session tel quel sans issue ni décision', async () => {
        world.handlers['pull-request'] = () => ({
            title: 'feat: virtual match',
            body: '## Pourquoi\n\nUn match.',
        });

        expect(await start()).toBe(0);
        expect(world.published[0].body).toBe('## Pourquoi\n\nUn match.');
    });

    it('garde le changement actif et ouvre un brouillon pour une tâche ouverte', async () => {
        leaveBrowserTaskOpen();

        expect(await start()).toBe(0);
        expect(world.find('archive')).toEqual([]);
        expect(world.published[0].draft).toBe(true);
        expect(world.published[0].body).toContain('3.1');
    });

    it("s'arrête sans pull request si le texte ne nomme pas la tâche ouverte", async () => {
        leaveBrowserTaskOpen();
        world.handlers['pull-request'] = () => ({
            title: 'feat: x',
            body: 'Tout est prêt.',
        });

        expect(await start()).toBe(1);
        expect(world.published).toEqual([]);
    });
});

describe('reprise', () => {
    /** Oublie les sessions du premier lancement et rend l'agent coopératif. */
    async function resume(): Promise<number> {
        world.handlers = {};
        world.failures = {};
        world.sessions.length = 0;
        world.events.length = 0;

        return start();
    }

    beforeEach(async () => {
        failSection('2');
        world.failures = {};
        await start();
    });

    it('reprend à la première section inachevée, sans refaire le council', async () => {
        expect(await resume()).toBe(0);
        expect(world.labels().slice(0, 2)).toEqual(['apply-2', 'apply-3']);
        expect(world.events.join()).not.toContain('branche');
    });

    it('revient sur la branche du changement', async () => {
        world.branch = 'main';

        expect(await resume()).toBe(0);
        expect(world.branch).toBe('feat/virtual-match');
    });

    it("refuse de quitter une autre branche dont l'arbre est modifié", async () => {
        world.branch = 'main';
        world.modified = ['M app/Match.php'];

        expect(await resume()).toBe(1);
        expect(world.branch).toBe('main');
        expect(world.sessions).toEqual([]);
    });

    it('repart de zéro révision', async () => {
        world.edit('design.md', () => '# Design revu');
        world.handlers = { 'council-needs': () => objection('blocking') };
        await start();
        world.sessions.length = 0;
        world.handlers = {
            'council-needs': (_session, nth) =>
                nth === 1 ? objection('blocking') : objection('minor'),
        };

        expect(await start()).toBe(0);
        expect(world.find('revise')).toHaveLength(1);
    });

    it("reprend une correction interrompue pendant qu'une tâche est ouverte", async () => {
        world.handlers = {};
        leaveBrowserTaskOpen();
        world.handlers.review = (session) =>
            reviewed(session, [finding('high', 'app/Match.php')]);
        world.handlers.fix = () => ({
            status: 'blocked',
            question: 'Lequel ?',
            recommended: 'Le premier',
        });
        await start();
        world.sessions.length = 0;
        world.failures = { check: 1 };
        world.handlers = {};
        leaveBrowserTaskOpen();

        expect(await start()).toBe(0);
        expect(world.labels().slice(0, 3)).toEqual([
            'correction',
            'correction-reparation-1',
            'apply-3',
        ]);
        expect(world.find('repair')[0].args.OPEN_TASKS).toContain('3.1');
        expect(world.published.at(-1)?.draft).toBe(true);
    });

    it('refait council, conformité et revue avant un archivage interrompu, si le plan a changé', async () => {
        world.handlers = {
            archive: () => ({
                status: 'blocked',
                question: 'Laquelle garder ?',
                recommended: null,
            }),
        };
        await start();
        world.edit('specs/matches/spec.md', (spec) => `${spec}\nPrécisé.`);
        world.commit('docs(openspec): settle the overlap');

        expect(await resume()).toBe(0);
        expect(world.steps()).toEqual([
            'council-needs',
            'council-architecture',
            'council-execution',
            'conformity',
            'review',
            'archive',
            'pull-request',
        ]);
        expect(world.find('archive')[0].args.PARTIAL).toContain('arrêtée');
    });

    it('refait conformité et revue avant un archivage interrompu, si seul le code a changé', async () => {
        world.handlers = {
            archive: () => ({
                status: 'blocked',
                question: 'Laquelle garder ?',
                recommended: null,
            }),
        };
        await start();
        world.commit('fix: by hand', 'app/Match.php');

        expect(await resume()).toBe(0);
        expect(world.steps()).toEqual([
            'conformity',
            'review',
            'archive',
            'pull-request',
        ]);
    });

    it("admet les fichiers modifiés d'une session d'écriture interrompue, et l'annonce", async () => {
        world.modified = ['M app/Match.php'];
        const apply = world.defaults.apply;
        world.defaults.apply = (session, nth) => {
            world.modified = [];

            return apply(session, nth);
        };

        expect(await resume()).toBe(0);
        expect(world.find('apply')[0].args.PARTIAL).toContain('c1');
        expect(world.find('apply')[1].args.PARTIAL).toBe(
            'Aucun travail commencé.',
        );
    });

    it('refuse les fichiers modifiés après un arrêt hors écriture', async () => {
        world.handlers = { 'pull-request': () => ({}) };
        await start();
        world.modified = ['M app/Match.php'];

        expect(await resume()).toBe(1);
        expect(world.sessions).toEqual([]);
        expect(world.said.at(-1)).toContain('app/Match.php');
    });

    it("relit le plan avant l'apply quand le mainteneur l'a changé", async () => {
        world.edit('design.md', () => '# Design revu');
        world.commit('docs(openspec): settle the tie');

        expect(await resume()).toBe(0);
        expect(world.steps().slice(0, 4)).toEqual([
            'council-needs',
            'council-architecture',
            'council-execution',
            'apply',
        ]);
    });

    it('reprend la section interrompue après une révision du plan', async () => {
        world.failures = { check: 99 };
        world.handlers = {};
        await start();
        world.edit('design.md', () => '# Design revu');
        world.commit('docs(openspec): settle the tie');
        world.handlers = {};
        world.failures = {};
        world.sessions.length = 0;
        world.handlers['council-needs'] = (_session, nth) =>
            nth === 1 ? objection('blocking') : objection('minor');

        expect(await start()).toBe(0);
        expect(
            world.labels().filter((label) => !label.startsWith('council')),
        ).toEqual(expect.arrayContaining(['revision-1', 'apply-2', 'apply-3']));
        expect(world.find('apply')[0].label).toBe('apply-2');
    });

    it('refait la conformité et la revue après un commit du mainteneur', async () => {
        world.handlers = { 'pull-request': () => ({}) };
        await start();
        world.commit('fix: by hand', 'app/Match.php');

        expect(await resume()).toBe(0);
        expect(world.steps()).toEqual(['conformity', 'review', 'pull-request']);
    });

    it('met à jour la même pull request sans refaire une étape acceptée', async () => {
        await resume();

        expect(await resume()).toBe(0);
        expect(world.steps()).toEqual(['pull-request']);
        expect(world.published).toHaveLength(2);
    });

    it('relance la section dont la tâche était restée ouverte', async () => {
        world.handlers = {};
        leaveBrowserTaskOpen();
        await start();

        expect(await resume()).toBe(0);
        expect(world.steps()).toEqual([
            'apply',
            'conformity',
            'review',
            'archive',
            'pull-request',
        ]);
        expect(world.published.map(({ draft }) => draft)).toEqual([
            true,
            false,
        ]);
    });
});

// Spec ai-pipeline « Exécution sans mainteneur », design D5 d'issue-factory.
// Mutation nommée : la limite de décisions retirée.
describe('sous la factory', () => {
    const unattended = (request: Request = { change: 'virtual-match' }) =>
        runPipeline(request, { ...world.ports, isUnattended: true });

    /** La première session de l'étape pose ces questions, une par lancement. */
    function askFirst(step: 'propose' | 'apply' | 'repair', count: number) {
        world.handlers[step] = (session, nth) =>
            nth <= count
                ? {
                      status: 'blocked',
                      question: `Question ${nth} ?`,
                      recommended: `Réponse ${nth}`,
                  }
                : world.defaults[step](session, nth);
    }

    it("applique les réponses recommandées de l'intake sans rien demander, même sans terminal", async () => {
        world.changesOnMain = [];
        world.interactive = false;
        world.handlers.intake = () => ({
            name: 'virtual-match',
            type: 'feat',
            summary: 'Un match',
            questions: [
                { question: 'Un ex æquo gagne-t-il ?', recommended: 'Non' },
                { question: 'Combien de joueurs ?', recommended: 'Deux' },
            ],
        });

        expect(await unattended({ idea: 'un match' })).toBe(0);
        expect(world.events.join()).not.toContain('question');
        expect(world.find('propose')[0].args.ANSWERS).toBe(
            'Un ex æquo gagne-t-il ?\nRéponse : Non\n\nCombien de joueurs ?\nRéponse : Deux',
        );
        expect(world.state()?.decisions).toEqual([
            { question: 'Un ex æquo gagne-t-il ?', answer: 'Non' },
            { question: 'Combien de joueurs ?', answer: 'Deux' },
        ]);
    });

    it('relance la section bloquée avec la décision et le travail partiel', async () => {
        askFirst('apply', 1);

        expect(await unattended()).toBe(0);
        expect(world.labels().slice(3, 6)).toEqual([
            'apply-1',
            'apply-1',
            'apply-2',
        ]);
        const [first, second] = world.find('apply');
        expect(first.args).toMatchObject({
            DECISIONS: 'Aucun.',
            PARTIAL: 'Aucun travail commencé.',
        });
        expect(second.args.DECISIONS).toBe(
            '- Question 1 ?\n  Réponse appliquée : Réponse 1',
        );
        expect(second.args.PARTIAL).toContain('fichiers non commités');
        expect(world.find('conformity')[0].args.DECISIONS).toContain(
            'Réponse 1',
        );
        expect(world.find('review')[0].args.DECISIONS).toContain('Réponse 1');
    });

    it('relance la réparation bloquée, sans la compter comme un échec', async () => {
        world.failures = { check: 2 };
        askFirst('repair', 1);

        expect(await unattended()).toBe(0);
        expect(world.labels().slice(3, 8)).toEqual([
            'apply-1',
            'apply-1-reparation-1',
            'apply-1-reparation-1',
            'apply-1-reparation-2',
            'apply-2',
        ]);
        expect(world.find('repair')[1].args.DECISIONS).toContain('Réponse 1');
    });

    it('ajoute la décision aux réponses de la proposition qui repart', async () => {
        world.changesOnMain = [];
        askFirst('propose', 1);

        expect(await unattended({ idea: 'un match' })).toBe(0);
        expect(world.find('propose')[1].args.ANSWERS).toBe(
            'Question 1 ?\nRéponse : Réponse 1',
        );
    });

    it('arrête sans recommandation, en affichant la commande refusée', async () => {
        world.handlers.apply = () => ({
            status: 'blocked',
            question: 'Commande refusée : docker volume rm',
            recommended: null,
        });

        expect(await unattended()).toBe(1);
        expect(world.find('apply')).toHaveLength(1);
        expect(world.said.at(-1)).toContain('docker volume rm');
        expect(world.state()?.decisions).toEqual([]);
    });

    it("arrête à la quatrième question d'une étape, réparations comprises", async () => {
        world.failures = { check: 1 };
        askFirst('apply', 2);
        world.handlers.repair = (session, nth) =>
            nth > 5
                ? world.defaults.repair(session, nth)
                : {
                      status: 'blocked',
                      question: `Question ${nth + 2} ?`,
                      recommended: 'Oui',
                  };

        expect(await unattended()).toBe(1);
        expect(world.labels().slice(3)).toEqual([
            'apply-1',
            'apply-1',
            'apply-1',
            'apply-1-reparation-1',
            'apply-1-reparation-1',
        ]);
        expect(world.said.at(-1)).toContain('Question 4 ?');
        expect(world.state()?.decisions).toHaveLength(3);
    });

    it("rend la raison de l'arrêt à la factory, et rien après un succès", async () => {
        const reasons: string[] = [];
        const run = () =>
            runPipeline(
                { change: 'virtual-match' },
                {
                    ...world.ports,
                    isUnattended: true,
                    onStop: (reason) => void reasons.push(reason),
                },
            );
        world.handlers.apply = () => ({
            status: 'blocked',
            question: 'Un ex æquo gagne-t-il ?',
            recommended: null,
        });
        await run();
        expect(reasons).toEqual([
            expect.stringContaining('Un ex æquo gagne-t-il ?'),
        ]);

        world.handlers = {};
        expect(await run()).toBe(0);
        expect(reasons).toHaveLength(1);
    });

    it('laisse trois questions à chaque étape', async () => {
        world.handlers.apply = (session, nth) =>
            nth % 4 === 0
                ? world.defaults.apply(session, nth)
                : {
                      status: 'blocked',
                      question: `Question ${nth} ?`,
                      recommended: 'Oui',
                  };

        expect(await unattended()).toBe(0);
        expect(world.state()?.decisions).toHaveLength(9);
    });

    it('repose ses questions à la reprise à la main, sans perdre la décision déjà prise', async () => {
        world.handlers.apply = (session, nth) =>
            nth === 1
                ? {
                      status: 'blocked',
                      question: 'Question 1 ?',
                      recommended: 'Oui',
                  }
                : {
                      status: 'blocked',
                      question: 'Commande refusée ?',
                      recommended: nth === 2 ? null : 'Non',
                  };
        await unattended();

        expect(await start()).toBe(1);
        expect(world.find('apply')).toHaveLength(3);
        expect(world.find('apply')[2].args.DECISIONS).toContain('Question 1 ?');
        expect(world.state()?.decisions).toEqual([
            { question: 'Question 1 ?', answer: 'Oui' },
        ]);
    });
});

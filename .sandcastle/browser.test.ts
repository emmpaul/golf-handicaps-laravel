import { beforeEach, describe, expect, it } from 'vite-plus/test';
import { createBrowserProbe } from './browser.ts';

// Spec ai-pipeline « Poste du mainteneur pendant la vérification du navigateur », design D1 et D5
// de harden-agent-tooling. La liste des cibles lancées est la preuve : aucune n'arrête Vite.

/** Le contenu de `chrome.pid`, ou null sans fichier. */
let pid: string | null;
/** Le PID que `make browser` écrit s'il lance un Chrome, ou null s'il n'en lance pas. */
let launched: string | null;
let isInstalled: boolean;
let targets: string[];

beforeEach(() => {
    pid = null;
    launched = null;
    isInstalled = true;
    targets = [];
});

const createProbe = () =>
    createBrowserProbe({
        make: async (target) => {
            targets.push(target);

            if (target === 'browser') {
                pid = launched ?? pid;

                return { ok: isInstalled, output: '' };
            }

            pid = null;

            return { ok: true, output: '' };
        },
        readPid: () => pid,
    });

describe('isAvailable', () => {
    // Mutation nommée : fermer sans comparer.
    it('laisse ouvert le Chrome ouvert avant le lancement', async () => {
        pid = '100\n';
        const probe = createProbe();

        expect(await probe.isAvailable()).toBe(true);
        expect(targets).toEqual(['browser']);
    });

    // Mutation nommée : ne jamais fermer.
    it("ferme le Chrome qu'elle a ouvert", async () => {
        launched = '200\n';
        const probe = createProbe();

        expect(await probe.isAvailable()).toBe(true);
        expect(targets).toEqual(['browser', 'browser-stop']);
    });

    // Mutation nommée : le PID de départ lu à chaque vérification.
    it("ferme le Chrome qu'une session a laissé", async () => {
        const probe = createProbe();
        pid = '300\n';

        expect(await probe.isAvailable()).toBe(true);
        expect(targets).toEqual(['browser', 'browser-stop']);
    });

    // Mutation nommée : rendre toujours vrai.
    it('annonce un navigateur indisponible quand Chrome est absent', async () => {
        isInstalled = false;
        const probe = createProbe();

        expect(await probe.isAvailable()).toBe(false);
        expect(targets).toEqual(['browser']);
    });
});

describe('closeLeftover', () => {
    // Mutation nommée : fermer sans comparer.
    it('laisse ouvert le Chrome ouvert avant le lancement', async () => {
        pid = '100\n';
        const probe = createProbe();

        await probe.closeLeftover();
        expect(targets).toEqual([]);
    });

    // Mutation nommée : passer par `isAvailable()`, qui lance `browser`.
    it("ferme le Chrome qu'une session a laissé, sans en lancer un", async () => {
        const probe = createProbe();
        pid = '300\n';

        await probe.closeLeftover();
        expect(targets).toEqual(['browser-stop']);
    });
});

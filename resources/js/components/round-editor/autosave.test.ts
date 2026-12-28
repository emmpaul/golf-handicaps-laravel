import { router } from '@inertiajs/react';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { createCorrectionAutosave } from '@/components/round-editor/autosave';
import { cardEditorState } from '@/components/round-editor/form-state';
import type { EditorState } from '@/components/round-editor/form-state';
import { GAB_STROKES, HOLES, MANU_STROKES } from '@/tests/reference-round';

// Spec scorecard-import « Sauvegarde automatique de la correction d'un
// import », « Indicateur d'enregistrement », « Correction refusée hors
// vérification » and design D7: a PUT 1 s after the last change, one send at
// a time, an immediate send with `keepalive` when the page hides or closes, a
// new try 5 s after a network error or a 5xx, a stop on 409 (message of the
// server), 401, 404 and 422. Timers and `fetch` are simulated: each call waits
// for the response the test gives it.
// Mutations:
// - the delay reset by the send in flight (no `inFlight` guard: a change sent
//   while the previous PUT waits) → two parallel sends, the « during the send »
//   test goes red;
// - `keepalive` dropped from the immediate send → the pagehide and
//   visibilitychange tests go red;
// - the starting point empty instead of the opening state → the « nothing
//   changed » test sees a PUT and goes red;
// - no new try after a network error, or after 4 s → the retry test goes red;
// - the 409 retried as a network error, or its message replaced → the 409
//   test goes red;
// - the card compared with the last accepted one before the send in flight is
//   looked at → the two « put back during a send » tests go red;
// - the last accepted card kept after a failure → the « put back after a
//   failed send » test goes red.

const IMPORT = '0190a6b2-7c3e-7000-8000-0000000000c1';

/** The reference card as read: GAB then MANU, lines without player, totals read. */
const opening = (): EditorState =>
    cardEditorState({
        courseName: 'BETHPAGE BLACK',
        tees: 'Red',
        playedOn: '2026-10-17',
        holes: HOLES,
        lines: [
            {
                playerId: null,
                strokes: GAB_STROKES,
                readName: 'GAB',
                totals: { out: 38, in: 34, total: 72 },
            },
            {
                playerId: null,
                strokes: MANU_STROKES,
                readName: 'MANU',
                totals: { out: 46, in: 42, total: 88 },
            },
        ],
        parTotals: { out: 36, in: 35, total: 71 },
    });

/** The opening state where Manu (line 2) has `strokes` at hole 1. */
function withManuHole1(strokes: number): EditorState {
    const state = opening();
    state.lines[1].strokes[0] = strokes;

    return state;
}

type Call = { url: string; init: RequestInit };

function fakeFetch() {
    const calls: Call[] = [];
    const replies: ((response: Response) => void)[] = [];
    const failures: ((error: Error) => void)[] = [];

    return {
        calls,
        fetch: (url: string, init: RequestInit) => {
            calls.push({ url, init });

            return new Promise<Response>((resolve, reject) => {
                replies.push(resolve);
                failures.push(reject);
            });
        },
        reply: async (index: number, response: Response) => {
            replies[index](response);
            await vi.advanceTimersByTimeAsync(0);
        },
        fail: async (index: number) => {
            failures[index](new TypeError('Failed to fetch'));
            await vi.advanceTimersByTimeAsync(0);
        },
    };
}

const body = (call: Call) => JSON.parse(call.init.body as string);
const manuHole1 = (call: Call) => body(call).card.lines[1].strokes[0];
const methods = (calls: Call[]) => calls.map((call) => call.init.method);

const accepted = () => new Response(null, { status: 204 });
const expired = () =>
    Response.json({ message: 'Page Expired' }, { status: 419 });
const page = () => new Response('<html></html>');

function setup() {
    const server = fakeFetch();
    vi.stubGlobal('fetch', server.fetch);
    const statuses: string[] = [];
    const document = Object.assign(new EventTarget(), {
        visibilityState: 'visible' as DocumentVisibilityState,
    });
    const window = new EventTarget();
    const autosave = createCorrectionAutosave({
        importId: IMPORT,
        initial: opening(),
        window,
        document,
        onStatus: (status) => statuses.push(status.message),
    });

    return { server, statuses, document, window, autosave };
}

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('autosave of the correction of an import', () => {
    it('sends nothing and shows nothing while the opening state is unchanged', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(opening());
        await vi.advanceTimersByTimeAsync(10_000);

        expect(server.calls).toHaveLength(0);
        expect(statuses).toEqual([]);
    });

    it('sends one PUT of the whole card 1 s after a change', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(999);
        expect(server.calls).toHaveLength(0);

        await vi.advanceTimersByTimeAsync(1);
        expect(server.calls).toHaveLength(1);
        expect(server.calls[0].url).toBe(`/imports/${IMPORT}/correction`);
        expect(server.calls[0].init.method).toBe('PUT');
        expect(server.calls[0].init.keepalive).toBe(false);
        expect(body(server.calls[0])).toEqual({
            version: 1,
            card: {
                courseName: 'BETHPAGE BLACK',
                tees: 'Red',
                playedOn: '2026-10-17',
                holes: HOLES,
                lines: [
                    {
                        playerId: null,
                        strokes: GAB_STROKES,
                        readName: 'GAB',
                        totals: { out: 38, in: 34, total: 72 },
                    },
                    {
                        playerId: null,
                        strokes: [6, ...MANU_STROKES.slice(1)],
                        readName: 'MANU',
                        totals: { out: 46, in: 42, total: 88 },
                    },
                ],
                parTotals: { out: 36, in: 35, total: 71 },
            },
        });
    });

    it('goes from « Enregistrement… » to « Enregistré » when the server accepts', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        expect(statuses).toEqual(['Enregistrement…']);

        await server.reply(0, new Response(null, { status: 204 }));
        expect(statuses).toEqual(['Enregistrement…', 'Enregistré']);
    });

    it('sends three changes 300 ms apart once, 1 s after the last', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(300);
        autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(300);
        autosave.change(withManuHole1(4));
        await vi.advanceTimersByTimeAsync(999);
        expect(server.calls).toHaveLength(0);

        await vi.advanceTimersByTimeAsync(1);
        expect(server.calls).toHaveLength(1);
        expect(manuHole1(server.calls[0])).toBe(4);
    });

    it('sends a change made during a send at its end, with the last state only', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(1000);
        autosave.change(withManuHole1(4));
        await vi.advanceTimersByTimeAsync(1000);
        expect(server.calls).toHaveLength(1);

        await server.reply(0, new Response(null, { status: 204 }));
        expect(server.calls).toHaveLength(2);
        expect(manuHole1(server.calls[1])).toBe(4);
    });

    // Spec scorecard-import « Retour à la valeur enregistrée »: Manu has 7 at hole 1.
    it('sends the saved score put back during a send, at its end', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        autosave.change(withManuHole1(7));
        await vi.advanceTimersByTimeAsync(1000);
        expect(server.calls).toHaveLength(1);

        await server.reply(0, accepted());
        expect(server.calls).toHaveLength(2);
        expect(manuHole1(server.calls[1])).toBe(7);

        await server.reply(1, accepted());
        expect(statuses.at(-1)).toBe('Enregistré');
        await vi.advanceTimersByTimeAsync(10_000);
        expect(server.calls).toHaveLength(2);
    });

    it('sends the saved score put back during a send at once when the screen is left', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        autosave.change(withManuHole1(7));
        await vi.advanceTimersByTimeAsync(300);
        autosave.dispose();

        expect(server.calls).toHaveLength(2);
        expect(server.calls[1].init.keepalive).toBe(true);
        expect(manuHole1(server.calls[1])).toBe(7);
    });

    it('sends the saved score put back after a failed send', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.fail(0);
        autosave.change(withManuHole1(7));
        await vi.advanceTimersByTimeAsync(1000);
        expect(server.calls).toHaveLength(2);
        expect(manuHole1(server.calls[1])).toBe(7);

        await server.reply(1, accepted());
        expect(statuses.at(-1)).toBe('Enregistré');
    });

    it('sends at once with keepalive on pagehide', () => {
        const { server, window, autosave } = setup();

        autosave.change(withManuHole1(6));
        window.dispatchEvent(new Event('pagehide'));

        expect(server.calls).toHaveLength(1);
        expect(server.calls[0].init.keepalive).toBe(true);
        expect(manuHole1(server.calls[0])).toBe(6);
    });

    it('sends at once with keepalive when the page becomes hidden, not when it becomes visible', async () => {
        const { server, document, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(300);
        document.dispatchEvent(new Event('visibilitychange'));
        expect(server.calls).toHaveLength(0);

        document.visibilityState = 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
        expect(server.calls).toHaveLength(1);
        expect(server.calls[0].init.keepalive).toBe(true);
    });

    it('sends nothing on pagehide without a pending change', () => {
        const { server, window } = setup();

        window.dispatchEvent(new Event('pagehide'));

        expect(server.calls).toHaveLength(0);
    });

    it('shows « Modifications non enregistrées » on a network error and tries again 5 s later', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.fail(0);
        expect(statuses).toEqual([
            'Enregistrement…',
            'Modifications non enregistrées',
        ]);

        await vi.advanceTimersByTimeAsync(4999);
        expect(server.calls).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(1);
        expect(server.calls).toHaveLength(2);
        expect(manuHole1(server.calls[1])).toBe(6);
    });

    it('tries again 5 s after a 503', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, new Response(null, { status: 503 }));
        expect(statuses).toEqual([
            'Enregistrement…',
            'Modifications non enregistrées',
        ]);

        await vi.advanceTimersByTimeAsync(5000);
        expect(server.calls).toHaveLength(2);
    });

    it('shows the message of a 409 and sends nothing more', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(
            0,
            Response.json(
                { error: 'Cette carte est déjà enregistrée' },
                { status: 409 },
            ),
        );
        expect(statuses).toEqual([
            'Enregistrement…',
            'Cette carte est déjà enregistrée',
        ]);

        autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(10_000);
        expect(server.calls).toHaveLength(1);
    });

    it.each([401, 404, 422])(
        'shows « Modifications non enregistrées » on a %i and sends nothing more',
        async (status) => {
            const { server, statuses, autosave } = setup();

            autosave.change(withManuHole1(6));
            await vi.advanceTimersByTimeAsync(1000);
            await server.reply(
                0,
                Response.json({ error: 'Import introuvable' }, { status }),
            );
            expect(statuses).toEqual([
                'Enregistrement…',
                'Modifications non enregistrées',
            ]);

            autosave.change(withManuHole1(5));
            await vi.advanceTimersByTimeAsync(10_000);
            expect(server.calls).toHaveLength(1);
            expect(methods(server.calls)).toEqual(['PUT']);
        },
    );

    it('pause holds the pending send; resume sends the last state at once', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        autosave.pause();
        autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(10_000);
        expect(server.calls).toHaveLength(0);

        autosave.resume();
        await vi.advanceTimersByTimeAsync(0);
        expect(server.calls).toHaveLength(1);
        expect(manuHole1(server.calls[0])).toBe(5);
    });
});

// Spec scorecard-import « Correction renvoyée une seule fois » (design D7 of
// `surface-silent-failures`): the send that follows a failed one carries the
// latest card with `keepalive`, so the browser finishes it after the page is
// closed, and leaving the page adds no second copy of it. A change made since
// still leaves at once.
// Mutations:
// - `queued` left true after a failure → the « background », « closed » and
//   « in place of the new try » tests see a third request and go red;
// - `flush()` that does nothing during a send → the « leaves at once » test
//   goes red;
// - `keepalive` taken from the parameter of `send()` alone → the « closed »
//   and « in place of the new try » tests go red;
// - the new try that ignores `inFlight` → the « waits for the answer » test
//   sees a third request too early and goes red.
describe('correction sent again after a failed save', () => {
    /** Manu at hole 1: 6 is sent, 5 waits for its end, and that send fails. */
    async function failedWith5Waiting() {
        const context = setup();

        context.autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        context.autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(1000);
        await context.server.fail(0);
        expect(context.server.calls).toHaveLength(1);
        expect(manuHole1(context.server.calls[0])).toBe(6);

        return context;
    }

    /** The same, 5 s later: the new try carries 5 and waits for its answer. */
    async function sentAgainWith5() {
        const context = await failedWith5Waiting();

        await vi.advanceTimersByTimeAsync(4999);
        expect(context.server.calls).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(1);
        expect(context.server.calls).toHaveLength(2);
        expect(manuHole1(context.server.calls[1])).toBe(5);

        return context;
    }

    function hide(document: ReturnType<typeof setup>['document']) {
        document.visibilityState = 'hidden';
        document.dispatchEvent(new Event('visibilitychange'));
    }

    it('is sent once when the page goes to the background before the answer', async () => {
        const { server, document } = await sentAgainWith5();

        hide(document);

        expect(server.calls).toHaveLength(2);
    });

    it('is sent once, with keepalive, when the page is closed before the answer', async () => {
        const { server, window } = await sentAgainWith5();

        expect(server.calls[0].init.keepalive).toBe(false);
        expect(server.calls[1].init.keepalive).toBe(true);

        window.dispatchEvent(new Event('pagehide'));

        expect(server.calls).toHaveLength(2);
    });

    it('a change made since leaves at once when the page is hidden', async () => {
        const { server, document, autosave } = await sentAgainWith5();

        autosave.change(withManuHole1(4));
        await vi.advanceTimersByTimeAsync(300);
        hide(document);

        expect(server.calls).toHaveLength(3);
        expect(server.calls[2].init.keepalive).toBe(true);
        expect(manuHole1(server.calls[2])).toBe(4);
    });

    it('a change made since waits for the answer, then leaves without keepalive', async () => {
        const { server, autosave } = await sentAgainWith5();

        autosave.change(withManuHole1(4));
        await vi.advanceTimersByTimeAsync(1000);
        expect(server.calls).toHaveLength(2);

        await server.reply(1, accepted());
        expect(server.calls).toHaveLength(3);
        expect(server.calls[2].init.keepalive).toBe(false);
        expect(manuHole1(server.calls[2])).toBe(4);
    });

    it('a change made in place of the new try leaves with keepalive, once', async () => {
        const { server, window, autosave } = await failedWith5Waiting();

        await vi.advanceTimersByTimeAsync(2000);
        autosave.change(withManuHole1(4));
        await vi.advanceTimersByTimeAsync(1000);
        expect(server.calls).toHaveLength(2);
        expect(server.calls[1].init.keepalive).toBe(true);
        expect(manuHole1(server.calls[1])).toBe(4);

        window.dispatchEvent(new Event('pagehide'));

        expect(server.calls).toHaveLength(2);
    });
});

// Spec scorecard-import « Correction renvoyée après un jeton périmé » and
// « Jeton encore périmé au second envoi » (design D3 and D4 of
// `single-fetch-write`): a 419 renews the token by a GET of the page, then
// sends the latest card once more; a second 419 or a GET without answer counts
// as a failure of the server, and a screen already left tries nothing again.
// Mutations:
// - a first 419 made `failed` without a second send → every test of the block
//   goes red;
// - `settle()` that no longer returns on `stopped` → the « after the screen is
//   left » tests go red;
// - the body of the second send frozen at the first → the « during the
//   renewal » tests go red;
// - a second 419 made `refused` → the « two 419 » test goes red.
describe('correction refused for an expired token', () => {
    it('is sent again after a GET, without showing a failure, and the next change is saved too', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, expired());
        await server.reply(1, page());
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT']);
        expect(manuHole1(server.calls[2])).toBe(6);
        expect(statuses).toEqual(['Enregistrement…']);

        await server.reply(2, accepted());
        expect(statuses).toEqual(['Enregistrement…', 'Enregistré']);

        autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(1000);
        expect(server.calls).toHaveLength(4);
        expect(manuHole1(server.calls[3])).toBe(5);
    });

    it('is sent again after the screen is left', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(500);
        autosave.dispose();
        await server.reply(0, expired());
        await server.reply(1, page());
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT']);
        expect(manuHole1(server.calls[2])).toBe(6);

        await server.reply(2, accepted());
        expect(statuses).toEqual(['Enregistrement…']);
    });

    it('sends nothing more on a second 419 after the screen is left', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(500);
        autosave.dispose();
        await server.reply(0, expired());
        await server.reply(1, page());
        await server.reply(2, expired());
        await vi.advanceTimersByTimeAsync(20_000);

        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT']);
        expect(statuses).toEqual(['Enregistrement…']);
    });

    it('shows « Modifications non enregistrées » after two 419 and tries again 5 s later', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, expired());
        await server.reply(1, page());
        await server.reply(2, expired());
        expect(statuses).toEqual([
            'Enregistrement…',
            'Modifications non enregistrées',
        ]);

        await vi.advanceTimersByTimeAsync(4999);
        expect(server.calls).toHaveLength(3);
        await vi.advanceTimersByTimeAsync(1);
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT', 'PUT']);
        expect(manuHole1(server.calls[3])).toBe(6);

        await server.reply(3, accepted());
        expect(statuses).toEqual([
            'Enregistrement…',
            'Modifications non enregistrées',
            'Enregistrement…',
            'Enregistré',
        ]);
    });

    it('tries again 5 s after a network error during the renewal', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, expired());
        await server.fail(1);
        expect(statuses).toEqual([
            'Enregistrement…',
            'Modifications non enregistrées',
        ]);

        await vi.advanceTimersByTimeAsync(4999);
        expect(methods(server.calls)).toEqual(['PUT', 'GET']);
        await vi.advanceTimersByTimeAsync(1);
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT']);
        expect(manuHole1(server.calls[2])).toBe(6);
    });

    it('carries a change made during the renewal, and nothing is sent after it', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, expired());
        autosave.change(withManuHole1(5));
        await server.reply(1, page());
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT']);
        expect(manuHole1(server.calls[2])).toBe(5);

        await server.reply(2, accepted());
        await vi.advanceTimersByTimeAsync(20_000);
        expect(server.calls).toHaveLength(3);
        expect(statuses).toEqual(['Enregistrement…', 'Enregistré']);
    });

    it('never puts back the older score when the screen is left during the renewal', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, expired());
        autosave.change(withManuHole1(5));
        autosave.dispose();
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT']);
        expect(server.calls[2].init.keepalive).toBe(true);
        expect(manuHole1(server.calls[2])).toBe(5);

        await server.reply(2, accepted());
        await server.reply(1, page());
        expect(methods(server.calls)).toEqual(['PUT', 'GET', 'PUT', 'PUT']);
        expect(manuHole1(server.calls[3])).toBe(5);
    });

    it('shows the message of a 409 on the second send and sends nothing more', async () => {
        const { server, statuses, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(1000);
        await server.reply(0, expired());
        await server.reply(1, page());
        await server.reply(
            2,
            Response.json(
                { error: 'Cette carte est déjà enregistrée' },
                { status: 409 },
            ),
        );
        expect(statuses).toEqual([
            'Enregistrement…',
            'Cette carte est déjà enregistrée',
        ]);

        autosave.change(withManuHole1(5));
        await vi.advanceTimersByTimeAsync(20_000);
        expect(server.calls).toHaveLength(3);
    });
});

// Spec app-shell « Correction envoyée en quittant l'écran » (design D2 and D5
// of `single-fetch-write`): the prefetched pages are forgotten even when the
// screen that sent the correction is already left. The other outcomes are
// tested on the module, in `lib/fetch-write.test.ts`. Only `router.flushAll`
// is replaced, to count its calls.
// Mutation: the pages forgotten by `settle()`, after its return on `stopped`
// → red.
describe('autosave and the prefetch cache', () => {
    let flushAll: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
        flushAll = vi.spyOn(router, 'flushAll').mockImplementation(() => {});
    });

    afterEach(() => {
        flushAll.mockRestore();
    });

    it('flushes the prefetched pages once for a correction sent while leaving the screen', async () => {
        const { server, autosave } = setup();

        autosave.change(withManuHole1(6));
        await vi.advanceTimersByTimeAsync(500);
        autosave.dispose();
        expect(server.calls).toHaveLength(1);
        expect(manuHole1(server.calls[0])).toBe(6);

        await server.reply(0, new Response(null, { status: 204 }));
        expect(flushAll).toHaveBeenCalledTimes(1);
    });
});

import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { writeCallbacks } from '@/lib/single-write';
import type { WriteOutcome } from '@/lib/single-write';
import { playWrite } from '@/tests/writes';

// Design D1 of `single-write-outcome`: whatever way a visit ends, the screen
// gets one outcome out of four. The endings are played by the shared adapter,
// in the order of Inertia 3.9.1.
// Mutations:
// - the outcome not reset by `onStart` → the second visit of the same
//   callbacks, lost, reads `refused` and its test goes red;
// - the toast not read → the refusal by a toast reads `accepted` and goes red;
// - `left` mistaken for `accepted` (the address not compared) → the test of the
//   round saved goes red;
// - a callback played after `onFinish` still listened to → the late success
//   gives a second outcome and its test goes red.

const ROUND = '0190a6b2-7c3e-7000-8000-0000000000a1';
const REFUSAL = 'Ce joueur existe déjà';

beforeEach(() => {
    window.history.replaceState({}, '', '/rounds/new');
});

/** Callbacks whose outcomes are recorded, and the visit that plays them. */
function trackedWrite() {
    const onStart = vi.fn<() => void>();
    const outcomes: WriteOutcome[] = [];
    const callbacks = writeCallbacks({
        onStart,
        onSettled: (outcome) => outcomes.push(outcome),
    });

    return { callbacks, onStart, outcomes, visit: playWrite(callbacks) };
}

describe('writeCallbacks', () => {
    it('tells the start, and no outcome before the end', async () => {
        const { onStart, outcomes, visit } = trackedWrite();

        await visit.start();

        expect(onStart).toHaveBeenCalledTimes(1);
        expect(outcomes).toEqual([]);
    });

    it('gives `accepted` with the page and the `duplicate` flash', async () => {
        const { outcomes, visit } = trackedWrite();
        const flash = { duplicate: { roundId: ROUND } };

        await visit.start();
        await visit.accept({ props: { players: [] }, flash });

        expect(outcomes).toEqual([
            {
                kind: 'accepted',
                page: { url: '/rounds/new', props: { players: [] }, flash },
                flash: { duplicate: { roundId: ROUND } },
            },
        ]);
    });

    it('gives `accepted` when only the query of the address changes', async () => {
        const { outcomes, visit } = trackedWrite();

        await visit.start();
        await visit.accept({ url: '/rounds/new?page=2' });

        expect(outcomes.map(({ kind }) => kind)).toEqual(['accepted']);
    });

    it('gives `left` when the address goes from /rounds/new to /rounds', async () => {
        const { outcomes, visit } = trackedWrite();

        await visit.start();
        // Inertia shows the new address before it plays `onSuccess`.
        window.history.replaceState({}, '', '/rounds');
        await visit.accept({
            url: '/rounds',
            flash: { toast: { type: 'success', message: 'Round enregistré.' } },
        });

        expect(outcomes).toEqual([{ kind: 'left' }]);
    });

    it('gives `refused` with the errors of the fields', async () => {
        const { outcomes, visit } = trackedWrite();

        await visit.start();
        await visit.refuse({ name: REFUSAL });

        expect(outcomes).toEqual([
            { kind: 'refused', errors: { name: 'Ce joueur existe déjà' } },
        ]);
    });

    it('gives `refused` without field error for an `error` toast', async () => {
        const { outcomes, visit } = trackedWrite();

        await visit.start();
        await visit.refuseByToast(REFUSAL);

        expect(outcomes).toEqual([{ kind: 'refused', errors: {} }]);
    });

    it.each(['lose', 'interrupt'] as const)(
        'gives `unanswered` after %s()',
        async (end) => {
            const { outcomes, visit } = trackedWrite();

            await visit.start();
            await visit[end]();

            expect(outcomes).toEqual([{ kind: 'unanswered' }]);
        },
    );

    // `<Form>` gets its callbacks at the render, not at the sending: the same
    // ones serve every visit of the form.
    it('forgets the refusal of a first visit when the second is lost', async () => {
        const { outcomes, visit } = trackedWrite();

        await visit.start();
        await visit.refuse({ name: REFUSAL });
        await visit.start();
        await visit.lose();

        expect(outcomes.map(({ kind }) => kind)).toEqual([
            'refused',
            'unanswered',
        ]);
    });

    it('gives no second outcome for a success that comes after the end', async () => {
        const { outcomes, visit } = trackedWrite();

        await visit.start();
        await visit.interrupt();
        await visit.accept();

        expect(outcomes).toEqual([{ kind: 'unanswered' }]);
    });
});

import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { useSingleWrite, writeCallbacks } from '@/lib/single-write';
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
// Design D2, the hook that holds the wait. Mutations:
// - `writing` put back to `null` after `left` → its test goes red;
// - `writing` kept after an end that stays on the page → its case goes red.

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

describe('useSingleWrite', () => {
    /** The hook, and the visit of the write « save » tracked by it. */
    function trackedHook() {
        const { result } = renderHook(() => useSingleWrite<string>());

        return { result, visit: playWrite(result.current.track('save')) };
    }

    it('holds the write from the start of its visit, not before', async () => {
        const { result, visit } = trackedHook();

        expect(result.current.writing).toBeNull();

        await visit.start();

        expect(result.current.writing).toBe('save');
    });

    it.each<[string, (visit: ReturnType<typeof playWrite>) => Promise<void>]>([
        ['accepted', (visit) => visit.accept()],
        ['refused under a field', (visit) => visit.refuse({ name: REFUSAL })],
        ['refused by a toast', (visit) => visit.refuseByToast(REFUSAL)],
        ['cut by the network', (visit) => visit.lose()],
        ['interrupted by another visit', (visit) => visit.interrupt()],
    ])('holds nothing once the write is %s', async (_, end) => {
        const { result, visit } = trackedHook();

        await visit.start();
        await end(visit);

        expect(result.current.writing).toBeNull();
    });

    // Spec loading-feedback « Attentes de l'éditeur de round »: no button comes
    // back to life before the next page.
    it('still holds the write when the answer opens another page', async () => {
        const { result, visit } = trackedHook();

        await visit.start();
        await visit.accept({ url: '/rounds' });

        expect(result.current.writing).toBe('save');
    });
});

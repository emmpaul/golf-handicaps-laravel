import { router } from '@inertiajs/react';
import type { MockInstance } from 'vite-plus/test';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from 'vite-plus/test';

import { DeleteRound } from '@/components/rounds/delete-round';
import { ROUND } from '@/tests/reference-round';
import { expectInOrder, reservedBlock } from '@/tests/reserved-status';
import { LLANFAIR_COURSE } from '@/tests/worst-case';
import { playWrite } from '@/tests/writes';

// Spec rounds « Suppression d'un round » (« Texte de la feuille »,
// « Suppression annulée ») and loading-feedback « Attentes des joueurs et des
// rounds ». The router's delete verb is stubbed (jsdom cannot run a visit), and
// `playWrite` plays the visit callbacks it receives, in the order Inertia plays
// them. The orb paints on a canvas jsdom cannot draw.
// Mutations:
// - the date of the sheet written « 17 octobre 2026 » (formatPlayedOn) → the
//   text test goes red;
// - « Annuler » wired to the delete visit → the cancel test goes red;
// - « Annuler » put before « Supprimer » → the text test goes red;
// - the pending label without « … » → the deleting test goes red;
// - the action left enabled while deleting → the deleting test goes red;
// - the wait cut by any end of the visit → the test of the round deleted goes
//   red;
// - the wait kept whatever the end → the test of the lost network goes red.

vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => <canvas data-testid="orb" />,
}));

let remove: MockInstance<typeof router.delete>;

beforeEach(() => {
    remove = vi.spyOn(router, 'delete').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

function sheet(courseName = 'BETHPAGE BLACK') {
    render(
        <DeleteRound
            roundId={ROUND}
            courseName={courseName}
            playedOn="2026-10-17"
        />,
    );
}

async function openSheet() {
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));

    return screen.getByRole('alertdialog');
}

/** Confirms the deletion: its visit starts, then waits for the test to end it. */
async function startDeleting(dialog: HTMLElement) {
    await userEvent.click(
        within(dialog).getByRole('button', { name: 'Supprimer' }),
    );
    const deletion = playWrite(
        remove.mock.lastCall?.[1] as Parameters<typeof playWrite>[0],
    );
    await deletion.start();

    return deletion;
}

describe('DeleteRound', () => {
    it('shows « Supprimer ce round ? », the course and the date, then « Supprimer » and « Annuler »', async () => {
        sheet();

        const dialog = await openSheet();

        expect(
            within(dialog).getByRole('heading', {
                name: 'Supprimer ce round ?',
            }),
        ).toBeInTheDocument();
        expect(
            within(dialog).getByText(
                'BETHPAGE BLACK · 17 oct. 2026. Les index de tous les joueurs seront recalculés.',
            ),
        ).toBeInTheDocument();
        expect(
            within(dialog)
                .getAllByRole('button')
                .map((button) => button.textContent),
        ).toEqual(['Supprimer', 'Annuler']);
        expect(remove).not.toHaveBeenCalled();
    });

    // Spec rounds « Parcours long dans la feuille de suppression » (design D8).
    // jsdom lays nothing out, the width is measured in the browser.
    // Mutation: the wrap class dropped from AlertDialogDescription → red.
    it('wraps a course without spaces inside the word', async () => {
        sheet(LLANFAIR_COURSE);

        const dialog = await openSheet();

        expect(
            within(dialog).getByText(
                /^LLANFAIRPWLLGWYNGYLLGOGERYCHWYRNDROBWLL · 17 oct\. 2026\./,
            ),
        ).toHaveClass('[overflow-wrap:anywhere]');
    });

    it('shows « Suppression du round… » and disables « Supprimer » while deleting', async () => {
        sheet();

        const dialog = await openSheet();

        await startDeleting(dialog);

        expect(remove).toHaveBeenCalledTimes(1);
        expect(remove.mock.calls[0][0]).toBe(`/rounds/${ROUND}`);
        expect(within(dialog).getByRole('status').textContent).toBe(
            'Suppression du round…',
        );
        expect(
            within(dialog).getByRole('button', { name: 'Supprimer' }),
        ).toBeDisabled();
    });

    it('keeps the wait and « Supprimer » disabled once the round is deleted, until the list opens', async () => {
        sheet();
        const dialog = await openSheet();
        const deletion = await startDeleting(dialog);

        await deletion.accept({ url: '/rounds' });

        expect(within(dialog).getByRole('status').textContent).toBe(
            'Suppression du round…',
        );
        expect(
            within(dialog).getByRole('button', { name: 'Supprimer' }),
        ).toBeDisabled();
    });

    it('leaves the sheet open, « Supprimer » active again, when the network drops', async () => {
        sheet();
        const dialog = await openSheet();
        const deletion = await startDeleting(dialog);

        await deletion.lose();

        expect(screen.getByRole('alertdialog')).toBe(dialog);
        expect(dialog).not.toHaveAttribute('data-ending-style');
        expect(within(dialog).getByRole('status').textContent).toBe('');
        expect(
            within(dialog).getByRole('button', { name: 'Supprimer' }),
        ).toBeEnabled();
    });

    // Spec loading-feedback « Attente et refus sans décalage », « Feuilles de
    // suppression ». Mutation: the wait put back after the buttons → red.
    it('reserves the wait between the text and « Supprimer », « Annuler »', async () => {
        sheet();

        const dialog = await openSheet();
        const text = within(dialog).getByText(/^BETHPAGE BLACK · 17 oct/);

        expectInOrder(
            text,
            reservedBlock(within(dialog).getByRole('status')),
            within(dialog).getByRole('button', { name: 'Supprimer' }),
            within(dialog).getByRole('button', { name: 'Annuler' }),
        );
        // The block takes the place of the margin of the text.
        expect(text).not.toHaveClass('mb-2');
    });

    // B3, DO33: « Supprimer » then Enter must not delete the round.
    // Mutation: `initialFocus` dropped from AlertDialogContent → the focus is
    // on « Supprimer », this test goes red.
    it('opens with the focus on « Annuler »', async () => {
        sheet();

        const dialog = await openSheet();

        await waitFor(() => {
            expect(document.activeElement).toBe(
                within(dialog).getByRole('button', { name: 'Annuler' }),
            );
        });
    });

    it('sends nothing when « Annuler » is touched', async () => {
        sheet();

        const dialog = await openSheet();

        await userEvent.click(
            within(dialog).getByRole('button', { name: 'Annuler' }),
        );

        expect(remove).not.toHaveBeenCalled();
    });
});

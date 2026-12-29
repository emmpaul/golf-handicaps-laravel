import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { EditorSaveBar } from '@/components/round-editor/editor-save-bar';
import { installOfflineHandling } from '@/lib/offline';
import { expectInOrder } from '@/tests/reserved-status';

// Spec rounds « Barre d'enregistrement de l'éditeur » (« Problèmes restants »,
// « Carte cohérente ») and loading-feedback « Attentes de l'éditeur de
// round ». The orb paints on a canvas jsdom cannot draw; jsdom has no
// matchMedia (read by the orb for reduced motion).
// Mutations:
// - the button left enabled with a problem → the problems test goes red;
// - the messages joined by « , » instead of « · » → the two messages test
//   goes red;
// - the messages painted `text-ink-2` instead of `text-accent` → the problems
//   test goes red;
// - « Enregistrer » enabled while saving → the saving test goes red.
// Spec loading-feedback « Enregistrement d'un round », « Problème apparu
// pendant l'enregistrement » (design D4 of polish-mobile-feel):
// - the row above the button mounted only while saving, or with a problem →
//   the row test goes red;
// - `min-h-6` removed from the row → the row test goes red;
// - the wait put back under the button → the row test goes red;
// - the problems shown before the wait → the « problem while saving » test
//   goes red.

vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => <canvas data-testid="orb" />,
}));

vi.mock('@inertiajs/react', async (importOriginal) =>
    (await import('@/tests/page-address')).inertiaAtNewRound(importOriginal),
);

vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
}));

/** The row reserved above the button: the wait or the problems. */
const statusRow = () => screen.getByRole('status').parentElement!;

const unassigned = { message: 'Ligne sans joueur', cells: ['player0:player'] };

describe('EditorSaveBar', () => {
    // Spec visual-theme « Animations du design », « Bouton d'enregistrement »
    // and « Appui » (design D9 of polish-mobile-feel): fill and text change in
    // 300 ms (`ease`), the press scales to 0,98 in 150 ms. Mutation: one
    // duration for every property (`duration-(--dur-swap)`) → red.
    it('turns « Enregistrer » on in 300 ms and presses it to 0,98 in 150 ms', () => {
        render(
            <EditorSaveBar problems={[]} saving={false} onSave={() => {}} />,
        );

        const button = screen.getByRole('button', { name: 'Enregistrer' });

        expect(button).toHaveClass(
            '[transition:background-color_var(--dur-swap)_ease,color_var(--dur-swap)_ease,border-color_var(--dur-swap)_ease,scale_var(--dur-press)_ease-out]',
            'active:not-disabled:scale-[0.98]',
        );
        expect(button).not.toHaveClass('duration-(--dur-swap)');
    });

    it('shows the message of the line without player in amber and the blocked « 1 problème à corriger »', () => {
        render(
            <EditorSaveBar
                problems={[unassigned]}
                saving={false}
                onSave={() => {}}
            />,
        );

        const messages = screen.getByRole('list', { name: 'Problèmes' });
        const button = screen.getByRole('button', {
            name: '1 problème à corriger',
        });

        expect(messages.textContent).toBe('Ligne sans joueur');
        expect(messages.parentElement).toHaveClass('text-accent');
        expect(button).toBeDisabled();
        expect(button).toHaveClass(
            'h-14',
            'rounded-14',
            'disabled:bg-surface-3',
            'disabled:text-ink-3',
        );
    });

    it('joins the remaining messages by « · », the identical ones counted', () => {
        render(
            <EditorSaveBar
                problems={[
                    unassigned,
                    { message: 'Case vide', cells: ['player1:3'] },
                    { message: 'Case vide', cells: ['player1:4'] },
                ]}
                saving={false}
                onSave={() => {}}
            />,
        );

        expect(
            screen.getByRole('list', { name: 'Problèmes' }).textContent,
        ).toBe('Ligne sans joueur · Case vide (×2)');
        expect(
            screen.getByRole('button', { name: '3 problèmes à corriger' }),
        ).toBeDisabled();
    });

    // L12, DO43: a screen reader hears the problems as a list named
    // « Problèmes », one item per message, the « · » between them being
    // decoration. Mutation: the messages joined in one span again → no list,
    // this test goes red.
    it('lists the remaining messages under the name « Problèmes »', () => {
        render(
            <EditorSaveBar
                problems={[
                    unassigned,
                    { message: 'Case vide', cells: ['player1:3'] },
                    { message: 'Case vide', cells: ['player1:4'] },
                ]}
                saving={false}
                onSave={() => {}}
            />,
        );

        const list = screen.getByRole('list', { name: 'Problèmes' });

        expect(
            within(list)
                .getAllByRole('listitem')
                .map((item) => item.textContent),
        ).toEqual(['Ligne sans joueur', ' · Case vide (×2)']);
        expect(list.querySelector('[aria-hidden="true"]')?.textContent).toBe(
            ' · ',
        );
    });

    it('shows no message and « Enregistrer » in ink on a coherent card', async () => {
        const onSave = vi.fn();

        render(<EditorSaveBar problems={[]} saving={false} onSave={onSave} />);

        const button = screen.getByRole('button', { name: 'Enregistrer' });

        expect(screen.queryByRole('list', { name: 'Problèmes' })).toBeNull();
        expect(button).toBeEnabled();
        expect(button).toHaveClass('bg-ink', 'text-bg');

        await userEvent.click(button);

        expect(onSave).toHaveBeenCalledTimes(1);
    });

    it('shows « Enregistrement du round… » and disables the button while saving', () => {
        render(<EditorSaveBar problems={[]} saving onSave={() => {}} />);

        expect(screen.getByRole('status').textContent).toBe(
            'Enregistrement du round…',
        );
        expect(
            screen.getByRole('button', { name: 'Enregistrer' }),
        ).toBeDisabled();
    });

    it('keeps one row of 24 px above the button, empty, with the problems, then with the wait', () => {
        const bar = (problems: (typeof unassigned)[], saving: boolean) => (
            <EditorSaveBar
                problems={problems}
                saving={saving}
                onSave={() => {}}
            />
        );
        const { rerender } = render(bar([], false));
        const row = statusRow();

        expect(row).toHaveClass('min-h-6');
        expect(row.textContent).toBe('');
        expectInOrder(row, screen.getByRole('button'));

        rerender(bar([unassigned], false));

        expect(row).toContainElement(
            screen.getByRole('list', { name: 'Problèmes' }),
        );
        expect(row.textContent).toBe('Ligne sans joueur');

        rerender(bar([], true));

        expect(statusRow()).toBe(row);
        expect(row.textContent).toBe('Enregistrement du round…');
    });

    it('shows the wait alone when a problem appears while saving, then the problem', () => {
        const emptied = { message: 'Case vide', cells: ['player0:3'] };
        const { rerender } = render(
            <EditorSaveBar problems={[emptied]} saving onSave={() => {}} />,
        );

        expect(statusRow().textContent).toBe('Enregistrement du round…');
        expect(screen.queryByRole('list', { name: 'Problèmes' })).toBeNull();

        rerender(
            <EditorSaveBar
                problems={[emptied]}
                saving={false}
                onSave={() => {}}
            />,
        );

        expect(statusRow().textContent).toBe('Case vide');
    });

    // Spec offline-mode « Éditeur de round » (design D5 of
    // polish-mobile-feel). Mutations: the pill `fixed` → red; the pill in the
    // row of the problems, which it would push → red.
    it('puts the offline pill on its top edge, out of the flow', () => {
        const uninstall = installOfflineHandling();
        render(
            <EditorSaveBar
                problems={[unassigned]}
                saving={false}
                onSave={() => {}}
            />,
        );
        const pill = () =>
            document.querySelector<HTMLElement>('[data-slot="offline-pill"]');

        expect(pill()).toBeNull();

        act(() => {
            window.dispatchEvent(new Event('offline'));
        });

        expect(pill()?.textContent).toBe('Hors ligne');
        expect(pill()).toHaveClass('absolute', 'bottom-full');
        expect(pill()).toHaveAttribute('aria-hidden', 'true');
        expect(pill()?.parentElement).toHaveClass('sticky');
        expect(pill()?.parentElement).toContainElement(
            screen.getByRole('button'),
        );
        expect(screen.getAllByRole('status')).toHaveLength(1);

        act(() => {
            window.dispatchEvent(new Event('online'));
        });
        uninstall();
    });
});

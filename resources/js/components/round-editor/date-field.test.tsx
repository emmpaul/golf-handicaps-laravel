import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vite-plus/test';

import { DateField } from '@/components/round-editor/date-field';

// Spec rounds « Choix de la date au calendrier » and « Calendrier utilisable
// au clavier et au doigt », on the real calendar (react-day-picker in a
// base-ui popover). The harness keeps the ISO value the editor would keep and
// labels the field « Date » as the editor does.
// Mutations:
// - Escape that keeps the day the arrows moved to (`onOpenChange` choosing the
//   day of `onDayFocus` on close) → the Escape test reads « 15 octobre 2026 »;
// - `weekStartsOn` forced to Sunday → the first column is « dimanche »;
// - `captionLayout="label"` → no month nor year list, the month and year test
//   goes red;
// - an arrow of the calendar left at 0,98 (the press class of the base kept) →
//   the press test goes red.

function Harness() {
    const [value, setValue] = useState<string | null>('2026-10-17');

    return (
        <>
            <label htmlFor="playedOn">Date</label>
            <DateField
                id="playedOn"
                value={value}
                invalid={false}
                onChange={setValue}
            />
            <output data-testid="iso">{value}</output>
        </>
    );
}

const dateField = () => screen.getByRole('button', { name: 'Date' });
const iso = () => screen.getByTestId('iso').textContent;

async function openCalendar() {
    await userEvent.click(dateField());

    return screen.findByRole('grid');
}

describe('DateField calendar', () => {
    it('opens on October 2026 with the 17th selected, Monday first', async () => {
        render(<Harness />);

        expect(dateField().textContent).toBe('17 octobre 2026');

        const grid = await openCalendar();

        expect(grid.getAttribute('aria-label')).toBe('octobre 2026');
        expect(
            grid
                .querySelector('[aria-selected="true"]')
                ?.getAttribute('data-day'),
        ).toBe('2026-10-17');
        expect(
            [...grid.querySelectorAll('thead th')].map((day) =>
                day.getAttribute('aria-label'),
            ),
        ).toEqual([
            'lundi',
            'mardi',
            'mercredi',
            'jeudi',
            'vendredi',
            'samedi',
            'dimanche',
        ]);
        expect(
            within(grid).getAllByRole('gridcell')[0].getAttribute('data-day'),
        ).toBe('2026-09-28');
    });

    it('picks the 15th with two Left arrows and Enter, then gives the focus back to « Date »', async () => {
        render(<Harness />);

        dateField().focus();
        await userEvent.keyboard('{Enter}');
        await screen.findByRole('grid');

        await waitFor(() =>
            expect(document.activeElement?.getAttribute('aria-label')).toBe(
                'samedi 17 octobre 2026, sélectionné',
            ),
        );

        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{Enter}');
        await waitFor(() => expect(screen.queryByRole('grid')).toBeNull());

        expect(dateField().textContent).toBe('15 octobre 2026');
        expect(iso()).toBe('2026-10-15');
        await waitFor(() => expect(document.activeElement).toBe(dateField()));
    });

    it('closes on Escape without changing the date, even after moving with the arrows', async () => {
        render(<Harness />);

        await openCalendar();

        await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{Escape}');
        await waitFor(() => expect(screen.queryByRole('grid')).toBeNull());

        expect(dateField().textContent).toBe('17 octobre 2026');
        expect(iso()).toBe('2026-10-17');
        await waitFor(() => expect(document.activeElement).toBe(dateField()));
    });

    it('picks the 13th with a click', async () => {
        render(<Harness />);

        const grid = await openCalendar();

        await userEvent.click(
            within(grid).getByRole('button', { name: 'mardi 13 octobre 2026' }),
        );

        expect(dateField().textContent).toBe('13 octobre 2026');
        expect(iso()).toBe('2026-10-13');
    });

    // Spec visual-theme « Ouverture et fermeture du calendrier » (design D9 of
    // polish-mobile-feel): 0,95 → 1 in 250 ms, back in 150 ms, by a transition
    // that starts again from the current state. Mutations: the keyframes
    // (`animate-in`, `animate-out`) back → red; one duration for both
    // directions → red; a `motion-reduce:` class removed → red.
    it('opens from 0,95 in 250 ms and closes in 150 ms by a transition, never by keyframes', async () => {
        render(<Harness />);

        await openCalendar();
        const popup = document.querySelector('[data-slot="popover-content"]')!;

        expect(popup).toHaveClass(
            'origin-(--transform-origin)',
            'transition-[opacity,scale]',
            'duration-(--dur-fade)',
            'data-starting-style:scale-95',
            'data-starting-style:opacity-0',
            'data-ending-style:scale-95',
            'data-ending-style:opacity-0',
            'data-ending-style:duration-(--dur-press)',
            'motion-reduce:data-starting-style:scale-100',
            'motion-reduce:data-starting-style:opacity-100',
        );
        expect(popup.className).not.toMatch(/animate-(?:in|out)\b/);
    });

    // Spec visual-theme « Appui sur les boutons », « Calendrier de l'éditeur »
    // (design D4): the arrows only hold an icon, the days hold a number.
    it('presses the month arrows to 0,92 and a day to 0,98', async () => {
        render(<Harness />);

        const grid = await openCalendar();

        for (const name of [
            'Aller au mois précédent',
            'Aller au mois suivant',
        ]) {
            const arrow = screen.getByRole('button', { name });

            expect(arrow).toHaveClass(
                'active:not-disabled:not-aria-disabled:scale-92',
            );
            expect(arrow).not.toHaveClass(
                'active:not-disabled:not-aria-disabled:scale-[0.98]',
            );
            // Spec app-shell « Flèches du calendrier à 320 px » (design D7):
            // drawn on `--cell-size`, 40 px there. Mutation: `touch-target`
            // removed from `button_previous` → red.
            expect(arrow).toHaveClass('touch-target', 'size-(--cell-size)');
        }

        expect(
            within(grid).getByRole('button', { name: 'mardi 13 octobre 2026' }),
        ).toHaveClass('active:not-disabled:not-aria-disabled:scale-[0.98]');
    });

    it('chooses March, then 2025, then the 4th without paging month by month', async () => {
        render(<Harness />);

        await openCalendar();

        await userEvent.selectOptions(
            screen.getByRole('combobox', { name: 'Choisir le mois' }),
            'mars',
        );
        await userEvent.selectOptions(
            screen.getByRole('combobox', { name: "Choisir l'année" }),
            '2025',
        );
        await userEvent.click(
            within(screen.getByRole('grid', { name: 'mars 2025' })).getByRole(
                'button',
                { name: 'mardi 4 mars 2025' },
            ),
        );

        expect(dateField().textContent).toBe('4 mars 2025');
        expect(iso()).toBe('2025-03-04');
    });
});

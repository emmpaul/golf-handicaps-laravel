import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fr } from 'react-day-picker/locale';
import { describe, expect, it } from 'vite-plus/test';

import { Calendar } from '@/components/ui/calendar';

// Spec rounds « Calendrier utilisable au clavier et au doigt », on the
// primitive alone: no caller has to relay the focus (BUG-40).
// Mutation: `ref={ref}` removed from the button of `CalendarDayButton` → the
// focus stays on the 17th.

const OCTOBER_17 = new Date(2026, 9, 17);

describe('Calendar', () => {
    it('moves the focus to the 16th with the Left arrow', async () => {
        render(
            <Calendar
                mode="single"
                selected={OCTOBER_17}
                defaultMonth={OCTOBER_17}
                locale={fr}
            />,
        );

        screen
            .getByRole('button', {
                name: 'samedi 17 octobre 2026, sélectionné',
            })
            .focus();
        await userEvent.keyboard('{ArrowLeft}');

        expect(document.activeElement?.getAttribute('aria-label')).toBe(
            'vendredi 16 octobre 2026',
        );
    });
});

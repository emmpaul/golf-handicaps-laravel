import { router } from '@inertiajs/react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import {
    ComputationLink,
    RULE_LINES,
} from '@/components/handicaps/computation-help';
import { MANU } from '@/tests/reference-round';
import { RULE_TEXTS } from '@/tests/rule-texts';

// Spec handicap-index « Lien vers le calcul de l'index » and « Lignes de règle
// du calcul de l'index » (design D6 of index-computation-page). The seven
// lines are the literals of `@/tests/rule-texts`.
// Mutations: two lines swapped (the former order, « Index » before
// « Différentiels retenus ») or one word changed (« par + 3 », the straight
// apostrophe in « Différentiel d’un round ») → the RULE_LINES test goes red;
// `?joueur` dropped when the player is given → the player test goes red; the
// link sent to `/handicaps` → both href tests go red; the lines rendered under
// the link → the no-line test goes red; the link written as a <span onClick>
// → the keyboard test goes red.

function link(): HTMLElement {
    return screen.getByRole('link', { name: 'Comment l’index est calculé' });
}

describe('RULE_LINES', () => {
    it('holds the seven lines of the spec, word for word, in the order of the steps', () => {
        expect([...RULE_LINES]).toEqual(RULE_TEXTS);
    });
});

describe('ComputationLink', () => {
    it('links to /handicaps/calcul without a player', () => {
        render(<ComputationLink />);

        expect(link().getAttribute('href')).toBe('/handicaps/calcul');
    });

    it('keeps the given player in ?joueur=', () => {
        render(<ComputationLink playerId={MANU} />);

        expect(link().getAttribute('href')).toBe(
            `/handicaps/calcul?joueur=${MANU}`,
        );
    });

    it('renders none of the seven rule lines', () => {
        const { container } = render(<ComputationLink playerId={MANU} />);

        expect(container.textContent).toBe('Comment l’index est calculé');
        for (const line of RULE_TEXTS) {
            expect(screen.queryByText(line)).toBeNull();
        }
    });

    it('writes the link at text-link-13 in ink-2, 44 px high, underlined on hover', () => {
        render(<ComputationLink />);

        expect(link()).toHaveClass(
            'text-link-13',
            'text-ink-2',
            'min-h-11',
            'hover:underline',
        );
    });

    // Spec visual-theme « Appui sur les boutons ».
    // Mutation: `press-dim` removed → red.
    it('dims while pressed', () => {
        render(<ComputationLink />);

        expect(link()).toHaveClass('press-dim');
    });

    // Scenario « Ouvert au clavier »: Tab reaches the link, Enter opens the
    // page through the Inertia router.
    it('opens the page with Tab then Enter', async () => {
        const visit = vi.spyOn(router, 'visit').mockImplementation(() => {});
        render(<ComputationLink />);

        await userEvent.tab();

        expect(document.activeElement).toBe(link());

        await userEvent.keyboard('{Enter}');

        expect(visit).toHaveBeenCalledTimes(1);
        expect(visit.mock.calls[0][0]).toBe('/handicaps/calcul');
        visit.mockRestore();
    });
});

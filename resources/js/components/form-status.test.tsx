import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { FormStatus } from '@/components/form-status';

// Spec loading-feedback « Attente et refus sans décalage », « Attente annoncée
// dès son début »; design D4 of polish-mobile-feel. The orb paints on a canvas
// jsdom cannot draw; jsdom has no matchMedia (read by the orb).
// Mutations:
// - `min-h-6` removed → the test at rest goes red;
// - the refusal kept while waiting → the waiting test goes red;
// - `Pending` mounted only while waiting → the test at rest goes red.

vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => <canvas data-testid="orb" />,
}));

const block = () =>
    document.querySelector<HTMLElement>('[data-slot="form-status"]')!;

const TAKEN = { id: 'name-error', message: 'Ce joueur existe déjà' };

describe('FormStatus', () => {
    it('reserves 24 px at rest, around an empty status region', () => {
        render(<FormStatus label={null} orb="save" />);

        expect(block()).toHaveClass('min-h-6');
        expect(block()).toContainElement(screen.getByRole('status'));
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows the wait in the region mounted before it, without the former refusal', () => {
        const { rerender } = render(
            <FormStatus label={null} orb="save" refusals={[TAKEN]} />,
        );
        const region = screen.getByRole('status');

        rerender(
            <FormStatus
                label="Enregistrement du joueur…"
                orb="save"
                refusals={[TAKEN]}
            />,
        );

        expect(screen.getByRole('status')).toBe(region);
        expect(region.textContent).toBe('Enregistrement du joueur…');
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('shows the refusal in an alert with the given id, once nothing waits', () => {
        render(<FormStatus label={null} orb="save" refusals={[TAKEN]} />);

        const alert = screen.getByRole('alert');

        expect(alert.textContent).toBe('Ce joueur existe déjà');
        expect(alert.id).toBe('name-error');
        expect(alert).toHaveClass('text-body-12', 'text-signal');
        expect(block()).toContainElement(alert);
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('shows two refusals at once, and leaves out a field without refusal', () => {
        render(
            <FormStatus
                label={null}
                orb="save"
                refusals={[
                    { id: 'rating', message: 'Rating entre 40,0 et 90,0' },
                    { id: 'tees', message: undefined },
                    { id: 'slope', message: 'Slope entre 55 et 155' },
                ]}
            />,
        );

        expect(
            screen.getAllByRole('alert').map((alert) => alert.textContent),
        ).toEqual(['Rating entre 40,0 et 90,0', 'Slope entre 55 et 155']);
    });
});

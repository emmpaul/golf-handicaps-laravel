/// <reference types="node" />
import { readFileSync } from 'node:fs';
import {
    act,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { toast } from 'sonner';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { Toaster } from '@/components/ui/toaster';
import { showErrorToast, showFlashToast } from '@/lib/flash-toast';

// Spec app-shell « Message éphémère » (decision Q7): a confirmation in the
// light pill with the check, announced politely (role="status"); an error in
// the red pill without check, announced at once (role="alert"); a tap on the
// pill or its « Fermer le message » button closes it.
// Mutations: the error rendered with the confirmation style (bg-ink and check)
// → the error test goes red; roles swapped (status for an error) → both role
// tests go red; the pill's onClick removed → the tap test goes red.

afterEach(() => {
    act(() => {
        toast.dismiss();
    });
});

function pillOf(element: HTMLElement) {
    return element.closest<HTMLElement>('[data-slot="toast-pill"]')!;
}

function show(type: 'error' | 'success', message: string) {
    act(() => {
        showFlashToast({ toast: { type, message } });
    });
}

describe('Toaster with the flash toast', () => {
    it('shows a confirmation in the light pill with the check', async () => {
        render(<Toaster />);
        show('success', 'Round enregistré.');

        const status = await screen.findByRole('status');

        expect(status.textContent).toBe('Round enregistré.');
        expect(screen.queryByRole('alert')).toBeNull();
        expect(pillOf(status)).toHaveClass('bg-ink', 'text-bg', 'rounded-pill');
        expect(pillOf(status).querySelector('svg.lucide-check')).not.toBeNull();
    });

    it('shows an error in the red pill, without check', async () => {
        render(<Toaster />);
        show('error', 'Ce joueur existe déjà.');

        const alert = await screen.findByRole('alert');

        expect(alert.textContent).toBe('Ce joueur existe déjà.');
        expect(screen.queryByRole('status')).toBeNull();
        expect(pillOf(alert)).toHaveClass('bg-signal', 'text-bg');
        expect(pillOf(alert)).not.toHaveClass('bg-ink');
        expect(pillOf(alert).querySelector('svg.lucide-check')).toBeNull();
    });

    it('shows nothing for a flash without toast', () => {
        render(<Toaster />);

        act(() => {
            showFlashToast({});
        });

        expect(
            document.querySelectorAll('[data-slot="toast-pill"]'),
        ).toHaveLength(0);
    });

    // Spec app-shell « Message éphémère », design D4. The confirmation shown
    // last is the witness: once it is drawn, a second alert would be too.
    // Mutation: `{ id: message }` dropped from showErrorToast → two alerts, red.
    it('shows once an error repeated while it is on screen', async () => {
        render(<Toaster />);

        act(() => {
            showErrorToast('Photo non retirée. Réessaie.');
        });
        await screen.findByRole('alert');
        act(() => {
            showErrorToast('Photo non retirée. Réessaie.');
        });
        show('success', 'Round enregistré.');
        await screen.findByRole('status');

        expect(
            screen.getAllByRole('alert').map((alert) => alert.textContent),
        ).toEqual(['Photo non retirée. Réessaie.']);
    });

    it('closes the pill on a tap', async () => {
        render(<Toaster />);
        show('error', 'Ce joueur existe déjà.');

        fireEvent.click(pillOf(await screen.findByRole('alert')));

        await waitFor(() => {
            expect(screen.queryByText('Ce joueur existe déjà.')).toBeNull();
        });
    });

    it('closes the pill with the « Fermer le message » button', async () => {
        render(<Toaster />);
        show('success', 'Round enregistré.');

        fireEvent.click(
            await screen.findByRole('button', { name: 'Fermer le message' }),
        );

        await waitFor(() => {
            expect(screen.queryByText('Round enregistré.')).toBeNull();
        });
    });
});

// Spec visual-theme « Animations du design », scenario « Toast »: 16 px down
// and from the scale 0.96 to 1 in 400 ms (design curve), the opacity from 0 to
// 1 in 250 ms (`ease`), 2.2 s, then the same way back.
// Mutations: the pill dismissed as soon as it leaves → the « repart de même »
// test goes red (sonner removes it 200 ms later); one duration for the three
// properties → the transition test goes red; `duration: Infinity` removed from
// the Toaster → sonner closes on its own and the hover test goes red; the
// `data-mounted='false'` rule removed from app.css → the sonner test goes red.
describe('Toast motion (scenario « Toast »)', () => {
    const AWAY = ['-translate-y-4', 'scale-[0.96]', 'opacity-0'];

    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        act(() => {
            vi.runOnlyPendingTimers();
        });
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    /** Advances by steps of 10 ms, React drawing after each one. */
    function advance(ms: number) {
        for (let elapsed = 0; elapsed <= ms; elapsed += 10) {
            act(() => {
                vi.advanceTimersByTime(elapsed === 0 ? 0 : 10);
            });
        }
    }

    /** The pill of « Round enregistré. », drawn for the first time. */
    function open() {
        render(<Toaster />);
        show('success', 'Round enregistré.');
        advance(0);

        return pillOf(screen.getByRole('status'));
    }

    it('moves and scales in 400 ms on the design curve, and fades in 250 ms ease', () => {
        expect(open()).toHaveClass(
            '[transition:translate_var(--dur-sheet)_var(--ease-design),scale_var(--dur-sheet)_var(--ease-design),opacity_var(--dur-fade)_ease]',
        );
    });

    it('starts 16 px higher, at 0.96 and transparent, then takes its place', () => {
        const pill = open();

        expect(pill).toHaveClass(...AWAY);

        advance(100);

        for (const name of AWAY) {
            expect(pill).not.toHaveClass(name);
        }
    });

    it('stays 2.2 s, then leaves the same way and is gone only after its 400 ms', () => {
        const pill = open();

        advance(2150);
        expect(pill).not.toHaveClass('opacity-0');

        advance(50);
        expect(pill).toHaveClass(...AWAY);

        advance(390);
        expect(pill).toBeInTheDocument();

        advance(300);
        expect(pill).not.toBeInTheDocument();
    });

    it('leaves the same way on a tap, from its current state', () => {
        const pill = open();

        advance(100);
        fireEvent.click(pill);
        expect(pill).toHaveClass(...AWAY);

        advance(390);
        expect(pill).toBeInTheDocument();

        advance(300);
        expect(pill).not.toBeInTheDocument();
    });

    it('waits while the pointer is on it', () => {
        const pill = open();

        fireEvent.mouseEnter(pill);
        advance(10_000);
        expect(pill).not.toHaveClass('opacity-0');

        fireEvent.mouseLeave(pill);
        advance(2200);
        expect(pill).toHaveClass(...AWAY);
    });

    it('waits while its button has the focus of the keyboard', () => {
        const pill = open();
        const button = screen.getByRole('button', {
            name: 'Fermer le message',
        });

        act(() => button.focus());
        advance(10_000);
        expect(pill).not.toHaveClass('opacity-0');

        act(() => button.blur());
        advance(2200);
        expect(pill).toHaveClass(...AWAY);
    });

    it('waits while the application is in the background', () => {
        const pill = open();
        const hidden = vi.spyOn(document, 'hidden', 'get');

        hidden.mockReturnValue(true);
        fireEvent(document, new Event('visibilitychange'));
        advance(10_000);
        expect(pill).not.toHaveClass('opacity-0');

        hidden.mockReturnValue(false);
        fireEvent(document, new Event('visibilitychange'));
        advance(2200);
        expect(pill).toHaveClass(...AWAY);
    });

    it('neither moves nor scales under reduced motion', () => {
        const pill = open();

        expect(pill).toHaveClass(
            'motion-reduce:translate-none',
            'motion-reduce:scale-none',
        );
    });

    it('takes from sonner its own entrance, 40 px in 400 ms', () => {
        const rule = readFileSync('resources/css/app.css', 'utf8').match(
            /\[data-sonner-toaster\] \[data-sonner-toast\]\[data-mounted='false'\]\s*\{([^}]*)\}/,
        )?.[1];

        expect(rule).toMatch(/--y:\s*translateY\(0\);/);
        expect(rule).toMatch(/opacity:\s*1;/);
    });
});

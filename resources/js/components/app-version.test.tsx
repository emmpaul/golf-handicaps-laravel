import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { AppVersion } from '@/components/app-version';

// Spec app-version « Version affichée dans l'interface ».
// Mutations: the full sha shown instead of its first 7 characters → the
// « v0.6.0 · 4794e1b » test goes red; the link kept at 0.0.0 → the
// « v0.0.0 » test goes red.
// Spec app-shell « Bas de page avec le bandeau, écran large » (design D5 of
// polish-mobile-feel): the line is 44 px high at any width, so the offline
// pill covers it alone. Mutation: `max-md:min-h-11` back → the height test
// goes red.

describe('AppVersion', () => {
    it('shows the version and the short commit, linked to the release', () => {
        render(
            <AppVersion
                version="0.6.0"
                commit="4794e1b0c0ffee00000000000000000000000000"
            />,
        );

        expect(
            screen
                .getByRole('link', { name: 'v0.6.0 · 4794e1b' })
                .getAttribute('href'),
        ).toBe(
            'https://github.com/emmpaul/golf-handicaps-laravel/releases/tag/v0.6.0',
        );
    });

    it('shows the version alone without a known commit, linked to the release', () => {
        render(<AppVersion version="0.6.0" commit={null} />);

        expect(
            screen.getByRole('link', { name: 'v0.6.0' }).getAttribute('href'),
        ).toBe(
            'https://github.com/emmpaul/golf-handicaps-laravel/releases/tag/v0.6.0',
        );
    });

    it('shows v0.0.0 as plain text, without a link', () => {
        render(<AppVersion version="0.0.0" commit={null} />);

        expect(screen.getByText('v0.0.0').tagName).toBe('SPAN');
        expect(screen.queryByRole('link')).toBeNull();
    });

    it.each(['0.6.0', '0.0.0'])(
        'is 44 px high at any width (v%s)',
        (version) => {
            render(<AppVersion version={version} commit={null} />);

            const line = screen.getByText(`v${version}`);

            expect(line).toHaveClass('min-h-11');
            expect(line.className).not.toContain('max-md:');
        },
    );

    // Spec visual-theme « Lien dans un texte ou un message »: the line answers
    // when it is a link; plain text does nothing.
    // Mutation: `press-dim` removed from the link, or put on the text → red.
    it('dims the link while pressed, not the plain text', () => {
        const { rerender } = render(
            <AppVersion version="0.6.0" commit={null} />,
        );

        expect(screen.getByText('v0.6.0')).toHaveClass('press-dim');

        rerender(<AppVersion version="0.0.0" commit={null} />);

        expect(screen.getByText('v0.0.0')).not.toHaveClass('press-dim');
    });

    // V3, DO45: the closed scale of the theme has no `text-xs` (it gave no
    // style): the line is in Geist Mono 500, 11 px (`text-section`), grey.
    // Mutation: `text-xs` back → red.
    it('writes the line in Geist Mono 11 px, grey', () => {
        render(<AppVersion version="0.6.0" commit={null} />);

        const footer = screen.getByRole('contentinfo');

        expect(footer).toHaveClass(
            'font-mono',
            'text-section',
            'tracking-normal',
            'text-ink-2',
        );
        expect(footer).not.toHaveClass('text-xs');
    });
});

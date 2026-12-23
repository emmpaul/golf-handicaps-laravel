import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vite-plus/test';

import { DistancesBlock } from '@/components/round-editor/distances-block';

// L11, DO42: the « Distances » block, folded under the grid (decision Q6),
// opens by itself when one of its distances is a problem, so the amber cell
// named by the save bar is in sight (an import read with a distance of 1200).
// Mutations: the block always folded (`open` dropped) → the first and third
// tests go red; open whenever any cell is invalid (not only `distance:*`) →
// the second test goes red.

const distances = Array.from({ length: 18 }, (_, hole) => 300 + hole);

function block(): HTMLDetailsElement {
    return screen
        .getByText('Distances')
        .closest('details') as HTMLDetailsElement;
}

describe('DistancesBlock', () => {
    it('opens by itself when a distance is invalid', () => {
        render(
            <DistancesBlock
                distances={distances}
                invalid={new Set(['distance:3'])}
                onCell={() => {}}
            />,
        );

        expect(block().open).toBe(true);
    });

    it('stays folded when only a cell of the grid is invalid', () => {
        render(
            <DistancesBlock
                distances={distances}
                invalid={new Set(['player0:3', 'par:3'])}
                onCell={() => {}}
            />,
        );

        expect(block().open).toBe(false);
    });

    it('opens when a distance becomes invalid, and folds again on a touch', async () => {
        const { rerender } = render(
            <DistancesBlock
                distances={distances}
                invalid={new Set()}
                onCell={() => {}}
            />,
        );
        expect(block().open).toBe(false);

        rerender(
            <DistancesBlock
                distances={distances}
                invalid={new Set(['distance:7'])}
                onCell={() => {}}
            />,
        );
        expect(block().open).toBe(true);

        await userEvent.click(screen.getByText('Distances'));
        expect(block().open).toBe(false);
    });

    // Spec visual-theme « Contenu révélé », scenario « Bloc Distances rouvert »,
    // and « Contenu présent à l'ouverture de la page », scenario « Distance déjà
    // en problème ». The class is there before the block opens: put on by
    // `toggle`, it would show the cells, hide them, then bring them back.
    // Mutations: the class set without condition → the second test goes red;
    // set only once `open` has changed → the first test goes red.
    it('reveals the cells of a block folded when the page opens, from the first opening', () => {
        render(
            <DistancesBlock
                distances={distances}
                invalid={new Set()}
                onCell={() => {}}
            />,
        );

        expect(block().open).toBe(false);
        expect(block()).toHaveClass('open:details-content:reveal');
    });

    it('leaves the cells open with the page without entrance, then reveals them once folded', async () => {
        render(
            <DistancesBlock
                distances={distances}
                invalid={new Set(['distance:3'])}
                onCell={() => {}}
            />,
        );

        expect(block().open).toBe(true);
        expect(block()).not.toHaveClass('open:details-content:reveal');

        await userEvent.click(screen.getByText('Distances'));

        await waitFor(() =>
            expect(block()).toHaveClass('open:details-content:reveal'),
        );
        expect(block().open).toBe(false);
    });

    // Spec visual-theme « Appui sur les boutons ».
    // Mutation: `press-dim` removed from the summary → red.
    it('dims « Distances » while pressed', () => {
        render(
            <DistancesBlock
                distances={distances}
                invalid={new Set()}
                onCell={() => {}}
            />,
        );

        expect(screen.getByText('Distances').closest('summary')).toHaveClass(
            'press-dim',
        );
    });
});

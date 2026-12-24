import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { RoundScorecard } from '@/components/rounds/round-scorecard';
import {
    GAB,
    GAB_STROKES,
    HOLES,
    MANU,
    MANU_STROKES,
} from '@/tests/reference-round';
import { JEAN_FRANCOIS, JEAN_PHILIPPE } from '@/tests/worst-case';

// Spec virtual-match « Carte combinée »: each column carries the first five
// letters of the name in capitals and the short date of the round. The page
// of a round sends no date and keeps its header (covered by rounds-show).
// Mutation: the date dropped from the header, or written with the year
// (« 19 nov. 2026 ») → this test goes red.

describe('RoundScorecard', () => {
    it('shows « 19 nov. » under « MANU » when the line has a date', () => {
        render(
            <RoundScorecard
                card={{
                    holes: HOLES,
                    lines: [
                        {
                            playerId: GAB,
                            name: 'Gab',
                            colorSlot: 0,
                            strokes: GAB_STROKES,
                            playedOn: '2026-11-18',
                        },
                        {
                            playerId: MANU,
                            name: 'Manu',
                            colorSlot: 1,
                            strokes: MANU_STROKES,
                            playedOn: '2026-11-19',
                        },
                    ],
                }}
            />,
        );

        const headers = within(
            screen.getByRole('table', { name: 'Carte de score' }),
        )
            .getAllByRole('columnheader')
            .slice(2)
            .map((header) =>
                Array.from(header.children).map((part) => part.textContent),
            );

        expect(headers).toEqual([
            ['GAB', '18 nov.'],
            ['MANU', '19 nov.'],
        ]);
    });

    // Spec rounds « Noms distincts sur la carte » in a combined card: the date
    // stays under the short name and in the name announced. Mutation: the
    // column announced by the name alone → red.
    it('heads look-alike names « JEA…F » and « JEA…P » over their dates, announced by full name and date', () => {
        const lines = [
            { playerId: GAB, name: JEAN_FRANCOIS, playedOn: '2026-11-18' },
            { playerId: MANU, name: JEAN_PHILIPPE, playedOn: '2026-11-19' },
        ].map((player, colorSlot) => ({
            ...player,
            colorSlot,
            strokes: GAB_STROKES,
        }));

        render(<RoundScorecard card={{ holes: HOLES, lines }} />);

        expect(
            screen.getByRole('columnheader', {
                name: 'Jean-François, 18 nov.',
            }).textContent,
        ).toBe('JEA…F18 nov.');
        expect(
            screen.getByRole('columnheader', {
                name: 'Jean-Philippe, 19 nov.',
            }).textContent,
        ).toBe('JEA…P19 nov.');
    });
});

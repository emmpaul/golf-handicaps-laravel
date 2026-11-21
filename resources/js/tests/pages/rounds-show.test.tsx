import { render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vite-plus/test';

import RoundsShow from '@/pages/rounds/show';
import type { RoundDetail, RoundVirtualMatch } from '@/pages/rounds/show';
import {
    GAB,
    GAB_STROKES,
    HOLES,
    MANU,
    MANU_STROKES,
    ROUND,
    SEAN,
} from '@/tests/reference-round';
import { ELOISE, JEAN_FRANCOIS, JEAN_PHILIPPE, ZOE } from '@/tests/worst-case';

const SEAN_ROUND = '0190a6b2-7c3e-7000-8000-0000000000b1';

// Spec rounds « En-tête d'un round », « Rating affichée sur le round »,
// « Carte de score d'un round », « Mise en page de la page d'un round »,
// « Photo et explication sur la page d'un round » and app-shell « Rangée du
// haut des pages ». The leaderboard itself: net-leaderboard.test.tsx; the
// deletion sheet: delete-round.test.tsx. Head renders nothing outside
// createInertiaApp; usePage is simulated for the top row; the orb paints on a
// canvas jsdom cannot draw.
// Mutations:
// - the date of the meta written « 17/10/2026 » → the header test goes red;
// - the tees of the meta left in their case (« Red ») → the header test goes
//   red;
// - « SANS RATING » not linked to /courses → the unrated test goes red;
// - the rating written « 71,4 · 144 » → the rated test goes red;
// - the leaderboard kept in the order of the card → the leaderboard test
//   reads Gab first and goes red;
// - the TOTAL row dropped → the card test finds no « TOTAL · PAR 71 »;
// - ALLER summed over holes 1 to 8 → the card test reads 33 and goes red;
// - the photo put above the legend → the photo test goes red;
// - ComputationLink removed → the link test goes red;
// - « Modifier » left at the foot of the page → the top row test goes red;
// - the suggestion put under the card, or the props of virtualMatch not
//   passed to it → the suggestion tests go red.

vi.mock('@inertiajs/react', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@inertiajs/react')>()),
    Head: () => null,
    usePage: () => ({ url: `/rounds/${ROUND}`, props: {} }),
}));

vi.mock('thinking-orbs', () => ({
    ThinkingOrb: () => <canvas data-testid="orb" />,
}));

const round: RoundDetail = {
    id: ROUND,
    courseName: 'BETHPAGE BLACK',
    tees: 'Red',
    playedOn: '2026-10-17',
    par: 71,
    hasPhoto: false,
    leaderboard: [
        {
            playerId: GAB,
            name: 'Gab',
            colorSlot: 0,
            gross: 72,
            indexBeforeT: 10,
            playingHandicap: 2,
            net: 70,
            rank: 2,
        },
        {
            playerId: MANU,
            name: 'Manu',
            colorSlot: 1,
            gross: 88,
            indexBeforeT: 174,
            playingHandicap: 23,
            net: 65,
            rank: 1,
        },
    ],
    rating: { rated: true, ratingT: 714, slope: 144 },
    card: {
        holes: HOLES,
        lines: [
            { playerId: GAB, name: 'Gab', colorSlot: 0, strokes: GAB_STROKES },
            {
                playerId: MANU,
                name: 'Manu',
                colorSlot: 1,
                strokes: MANU_STROKES,
            },
        ],
    },
};

/** The virtual match of the page without suggestion (design D6): the players of the card. */
const noSuggestion: RoundVirtualMatch = {
    suggested: [],
    picks: `${ROUND}.${GAB},${ROUND}.${MANU}`,
};

const withSean: RoundVirtualMatch = {
    suggested: [{ name: 'Sean', colorSlot: 2, playedOn: '2026-10-18' }],
    picks: `${ROUND}.${GAB},${ROUND}.${MANU},${SEAN_ROUND}.${SEAN}`,
};

const unrated: RoundDetail = {
    ...round,
    rating: { rated: false, ratingT: 710, slope: 113 },
};

/** The texts of the row headed `header` of the card, header first. */
function cardRow(header: string): string[] {
    const table = screen.getByRole('table', { name: 'Carte de score' });
    const row = within(table)
        .getByRole('rowheader', { name: header })
        .closest('tr') as HTMLElement;

    return [...row.children].map((cell) => cell.textContent ?? '');
}

const topRow = () =>
    document.querySelector('[data-slot="page-top-row"]') as HTMLElement;

describe('Round page', () => {
    it('titles the page with the course and joins the meta by « · »', () => {
        render(<RoundsShow round={unrated} virtualMatch={noSuggestion} />);

        expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
            'BETHPAGE BLACK',
        );
        expect(screen.getByTestId('round-meta').textContent).toBe(
            'RED · 17.10.2026 · PAR 71 · SANS RATING',
        );
    });

    it('links « SANS RATING » to /courses without rating', () => {
        render(<RoundsShow round={unrated} virtualMatch={noSuggestion} />);

        const rating = within(screen.getByTestId('round-meta')).getByRole(
            'link',
        );

        expect(rating.textContent).toBe('SANS RATING');
        expect(rating.getAttribute('href')).toBe('/courses');
    });

    it('ends the meta with « 71,4 / 144 », a link to /courses', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const rating = within(screen.getByTestId('round-meta')).getByRole(
            'link',
        );

        expect(screen.getByTestId('round-meta').textContent).toBe(
            'RED · 17.10.2026 · PAR 71 · 71,4 / 144',
        );
        expect(rating.textContent).toBe('71,4 / 144');
        expect(rating.getAttribute('href')).toBe('/courses');
        // Spec app-shell « Liens de rating et « Modifier » » (design D7).
        // Mutations: `touch-target` removed → red; `inline-block` removed: cut
        // on two lines, the link would have no single centre → red.
        expect(rating).toHaveClass('touch-target', 'inline-block');
        // Spec visual-theme « Lien dans un texte ou un message »: the link
        // answers, not the line around it. Mutation: `press-dim` moved to the
        // line → red.
        expect(rating).toHaveClass('press-dim');
        expect(screen.getByTestId('round-meta')).not.toHaveClass('press-dim');
    });

    it('ranks the leaderboard by net under « Classement net » and « Brut − hcp »', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const leaderboard = screen.getByRole('list', {
            name: 'Classement net',
        });

        expect(
            within(leaderboard)
                .getAllByRole('listitem')
                .map(
                    (line) =>
                        line.querySelector('[data-slot="leaderboard-name"]')
                            ?.textContent,
                ),
        ).toEqual(['Manu', 'Gab']);
        expect(screen.getByText('Brut − hcp').textContent).toBe('Brut − hcp');
    });

    it('shows a row per hole, then ALLER, RETOUR and TOTAL with the sums of each player', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const table = screen.getByRole('table', { name: 'Carte de score' });

        expect(
            within(table)
                .getAllByRole('columnheader')
                .map((header) => header.textContent),
        ).toEqual(['Trou', 'Par · idx', 'GAB', 'MANU']);
        expect(cardRow('1')).toEqual([
            '1',
            'P4 · 8',
            '5, bogey',
            '7, double bogey ou plus',
        ]);
        expect(cardRow('ALLER · PAR 36')).toEqual([
            'ALLER · PAR 36',
            '38',
            '46',
        ]);
        expect(cardRow('RETOUR · PAR 35')).toEqual([
            'RETOUR · PAR 35',
            '34',
            '42',
        ]);
        expect(cardRow('TOTAL · PAR 71')).toEqual([
            'TOTAL · PAR 71',
            '72',
            '88',
        ]);
        expect(
            within(table)
                .getAllByRole('rowheader')
                .map((header) => header.textContent),
        ).toEqual([
            '1',
            '2',
            '3',
            '4',
            '5',
            '6',
            '7',
            '8',
            '9',
            'ALLER · PAR 36',
            '10',
            '11',
            '12',
            '13',
            '14',
            '15',
            '16',
            '17',
            '18',
            'RETOUR · PAR 35',
            'TOTAL · PAR 71',
        ]);
    });

    // Spec « Noms distincts sur la carte ». Mutation: `aria-label` removed from
    // the header → no column is named « Jean-François » and the test goes red.
    it('heads look-alike names « JEA…F » and « JEA…P », announced by their full name', () => {
        const lines = [
            { playerId: GAB, name: JEAN_FRANCOIS },
            { playerId: MANU, name: JEAN_PHILIPPE },
            { playerId: SEAN, name: 'Manu' },
        ].map((player, colorSlot) => ({
            ...player,
            colorSlot,
            strokes: GAB_STROKES,
        }));

        render(
            <RoundsShow
                round={{ ...round, card: { holes: HOLES, lines } }}
                virtualMatch={noSuggestion}
            />,
        );

        const table = screen.getByRole('table', { name: 'Carte de score' });
        const headers = within(table).getAllByRole('columnheader');

        expect(headers.map((header) => header.textContent)).toEqual([
            'Trou',
            'Par · idx',
            'JEA…F',
            'JEA…P',
            'MANU',
        ]);
        expect(
            within(table).getByRole('columnheader', { name: 'Jean-François' }),
        ).toBe(headers[2]);
        expect(
            within(table).getByRole('columnheader', { name: 'Jean-Philippe' }),
        ).toBe(headers[3]);
        expect(within(table).getByRole('columnheader', { name: 'MANU' })).toBe(
            headers[4],
        );
    });

    // V2, DO47: at 320 px with four players, « RETOUR · PAR 35 » widens the
    // first two columns and the score columns fell to 41 px. They keep 44 px
    // at least, the card scrolls inside its own frame (focusable), never the
    // page, and a name too long for its column ends with « … ». jsdom lays out
    // nothing: the classes are the contract, measured in the browser pass.
    // Mutations: `min-w-8` back on the score cells → red; the frame without
    // `overflow-x-auto` → red; the header without `truncate-x` → red.
    it('keeps the score columns at 44 px at least, the card scrolling in its own frame', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const table = screen.getByRole('table', { name: 'Carte de score' });
        const frame = table.parentElement as HTMLElement;
        const gab = within(table).getByRole('columnheader', { name: 'GAB' });

        expect(frame).toHaveClass('overflow-x-auto');
        expect(frame.tabIndex).toBe(0);
        expect(gab).toHaveClass('min-w-11', 'max-w-[52px]', 'truncate-x');
        expect(gab).not.toHaveClass('min-w-8');
        expect(
            within(table).getAllByRole('cell', { name: '5, bogey' })[0],
        ).toHaveClass('min-w-11');
    });

    // Spec visual-theme « Noms accentués entiers », scenario « Carte de score »
    // (design D2): the frame that scrolls clips in height too, so it leaves 4 px
    // above the headers and takes them back. Mutations: `pt-1` dropped from the
    // frame → red; `min-w-0` dropped from the name of the leaderboard → red.
    it('heads the card « ÉLOÏS » and « ZOÉ » with room for their accents, the leaderboard cutting names in width only', () => {
        const lines = [
            { playerId: GAB, name: ELOISE },
            { playerId: MANU, name: ZOE },
        ].map((player, colorSlot) => ({
            ...player,
            colorSlot,
            strokes: GAB_STROKES,
        }));

        render(
            <RoundsShow
                round={{
                    ...round,
                    leaderboard: [{ ...round.leaderboard[0], name: ELOISE }],
                    card: { holes: HOLES, lines },
                }}
                virtualMatch={noSuggestion}
            />,
        );

        const table = screen.getByRole('table', { name: 'Carte de score' });

        expect(
            within(table)
                .getAllByRole('columnheader')
                .slice(2)
                .map((header) => header.textContent),
        ).toEqual(['ÉLOÏS', 'ZOÉ']);
        expect(table.parentElement).toHaveClass('-mt-1', 'pt-1');
        expect(
            within(
                screen.getByRole('list', { name: 'Classement net' }),
            ).getByText('Éloïse'),
        ).toHaveClass('truncate-x', 'min-w-0');
    });

    it('marks Gab’s 4 at hole 7 (par 5) birdie and his 5 at hole 1 bogey', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const mark = (hole: string) =>
            within(
                screen
                    .getByRole('table', { name: 'Carte de score' })
                    .querySelector('tbody') as HTMLElement,
            )
                .getByRole('rowheader', { name: hole })
                .closest('tr')
                ?.querySelectorAll('td')[1]
                .querySelector('[data-mark]')
                ?.getAttribute('data-mark');

        expect(mark('7')).toBe('birdie');
        expect(mark('1')).toBe('bogey');
    });

    it('shows the legend under the card', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const legend = screen.getByRole('list', { name: 'Légende' });

        expect(
            within(legend)
                .getAllByRole('listitem')
                .map((item) => item.textContent),
        ).toEqual(['Eagle', 'Birdie', 'Bogey', 'Double +']);
        expect(
            screen
                .getByRole('table', { name: 'Carte de score' })
                .compareDocumentPosition(legend) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('shows no « Carte du round » image without a photo', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        expect(
            screen.queryByRole('img', { name: 'Carte du round' }),
        ).toBeNull();
    });

    it('shows the photo « Carte du round » under the legend, linked to itself', () => {
        render(
            <RoundsShow
                round={{ ...round, hasPhoto: true }}
                virtualMatch={noSuggestion}
            />,
        );

        const photo = screen.getByRole('img', { name: 'Carte du round' });

        expect(photo.getAttribute('src')).toBe(`/rounds/${ROUND}/photo`);
        expect(photo.closest('a')?.getAttribute('href')).toBe(
            `/rounds/${ROUND}/photo`,
        );
        expect(photo).toHaveClass('aspect-[16/10]', 'rounded-12');
        expect(
            screen
                .getByRole('list', { name: 'Légende' })
                .compareDocumentPosition(photo) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    // Spec handicap-index « Lien vers le calcul de l'index »: a link to the
    // computation page, none of the rule lines on the page. Mutations: the
    // former folded block kept, or the link sent to /handicaps → red.
    it('links « Comment l’index est calculé » to /handicaps/calcul, without the rule lines', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        expect(
            screen
                .getByRole('link', { name: 'Comment l’index est calculé' })
                .getAttribute('href'),
        ).toBe('/handicaps/calcul');
        expect(
            screen.queryByText(
                'Score ajusté : chaque trou compte au plus par + 4.',
            ),
        ).toBeNull();
        expect(
            screen.queryByText(
                'Parcours sans rating : la course rating vaut le par du round et le slope 113.',
            ),
        ).toBeNull();
    });

    it('puts the back link « Rounds », « Modifier » and « Supprimer » in the top row', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        expect(
            within(topRow())
                .getByRole('link', { name: 'Rounds' })
                .getAttribute('href'),
        ).toBe('/rounds');
        expect(
            within(topRow())
                .getByRole('link', { name: 'Modifier' })
                .getAttribute('href'),
        ).toBe(`/rounds/${ROUND}/edit`);
        expect(
            within(topRow()).getByRole('button', { name: 'Supprimer' }),
        ).toBeInTheDocument();
    });

    // Spec virtual-match « Suggestion sur la page d'un round », « Lien de
    // comparaison sans suggestion » and rounds « Mise en page de la page d'un
    // round » (MODIFIED): the box or the link comes between the leaderboard
    // and the card. Its texts: virtual-match-suggestion.test.tsx.
    it('puts the suggestion of Sean between the leaderboard and the card, linked to the virtual match', () => {
        render(<RoundsShow round={round} virtualMatch={withSean} />);

        const box = screen.getByRole('complementary', {
            name: 'Partie virtuelle',
        });
        const follows = (a: Node, b: Node) =>
            (a.compareDocumentPosition(b) &
                Node.DOCUMENT_POSITION_FOLLOWING) !==
            0;

        expect(box).toHaveTextContent('Sean (18 oct.) a joué ce parcours.');
        expect(
            within(box)
                .getByRole('link', { name: 'Voir la partie virtuelle' })
                .getAttribute('href'),
        ).toBe(
            `/rounds/compare?course=BETHPAGE+BLACK&tees=Red&picks=${ROUND}.${GAB}%2C${ROUND}.${MANU}%2C${SEAN_ROUND}.${SEAN}`,
        );
        expect(
            follows(screen.getByRole('list', { name: 'Classement net' }), box),
        ).toBe(true);
        expect(
            follows(box, screen.getByRole('table', { name: 'Carte de score' })),
        ).toBe(true);
    });

    it('puts « Comparer avec d’autres rounds » between the leaderboard and the card without suggestion', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        const link = screen.getByRole('link', {
            name: "Comparer avec d'autres rounds",
        });

        expect(link.getAttribute('href')).toBe(
            `/rounds/compare?course=BETHPAGE+BLACK&tees=Red&picks=${ROUND}.${GAB}%2C${ROUND}.${MANU}`,
        );
        expect(
            screen
                .getByRole('list', { name: 'Classement net' })
                .compareDocumentPosition(link) &
                Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
        expect(
            link.compareDocumentPosition(
                screen.getByRole('table', { name: 'Carte de score' }),
            ) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    // Spec visual-theme « Action dessinée comme un lien ».
    // Mutation: `press-dim` removed from « Modifier » or « Supprimer » → red.
    it('dims « Modifier » and « Supprimer » while pressed', () => {
        render(<RoundsShow round={round} virtualMatch={noSuggestion} />);

        expect(
            within(topRow()).getByRole('link', { name: 'Modifier' }),
        ).toHaveClass('press-dim');
        expect(
            within(topRow()).getByRole('button', { name: 'Supprimer' }),
        ).toHaveClass('press-dim');
    });
});

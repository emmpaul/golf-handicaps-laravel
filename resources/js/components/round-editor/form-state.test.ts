import { describe, expect, it } from 'vite-plus/test';

import {
    cardEditorState,
    emptyEditorState,
    formReducer,
    formView,
    openForm,
} from '@/components/round-editor/form-state';
import type {
    EditorAction,
    FormGesture,
    FormState,
    KnownCourse,
} from '@/components/round-editor/form-state';
import {
    DISTANCES,
    GAB,
    GAB_STROKES,
    MANU,
    MANU_STROKES,
    PARS,
    REFERENCE_CARD,
    ROUND,
    SEAN,
    STROKE_INDEXES,
} from '@/tests/reference-round';

// Spec rounds « Saisie manuelle neuve sans alerte », « Détection de doublon »,
// « Lignes de joueur », « Pré-remplissage depuis un parcours connu » and
// design D2 of unify-round-editor-state: the rules of the editor state, without
// a render. What the grid and the list of players do with them is in
// round-editor.test.tsx.
// Mutations:
// - a check in default treated as an empty cell (marked only once left) → the
//   score of 16 test goes red;
// - `flagUntouchedEmpty` ignored → the saved round test goes red;
// - `duplicateOf` not reset to `null` by an edit → the seven « clears the
//   duplicate » tests go red;
// - the guard of `addLine` or of `removeLine` dropped → the test of the four
//   lines or of the only line goes red;
// - `total` applied to every line, or to a line without read totals → the « no
//   effect » test goes red;
// - the lines emptied by `course` → the known course test goes red;
// - the `key` of the lines left in the card sent → the card sent test goes red.

const BETHPAGE: KnownCourse = {
    courseName: 'BETHPAGE BLACK',
    tees: 'Red',
    pars: PARS,
    strokeIndexes: STROKE_INDEXES,
    distances: DISTANCES,
};

const manualEntry = () => openForm(emptyEditorState('2026-10-17'));
const referenceForm = () => openForm(cardEditorState(REFERENCE_CARD));

const play = (state: FormState, ...gestures: FormGesture[]) =>
    gestures.reduce(formReducer, state);

/** The view of a manual entry: an empty cell is marked only once left. */
const manualView = (state: FormState) =>
    formView(state, { flagUntouchedEmpty: false });

describe('formView, cells marked in error', () => {
    it('counts the 57 problems of a fresh entry without marking a cell', () => {
        const { problems, invalid } = manualView(manualEntry());

        expect(problems).toHaveLength(57);
        expect(invalid).toEqual(new Set());
    });

    it('marks an empty cell once left, and only that one', () => {
        const { problems, invalid } = manualView(
            play(manualEntry(), { type: 'leave', cell: 'par:1' }),
        );

        expect(invalid).toEqual(new Set(['par:1']));
        expect(problems).toHaveLength(57);
    });

    it('marks every empty cell of a saved round from the start', () => {
        const { invalid } = formView(manualEntry(), {
            flagUntouchedEmpty: true,
        });

        expect(invalid.size).toBe(57);
    });

    it('marks a score of 16 without waiting for the cell to be left', () => {
        const opened = manualEntry();
        const { key } = opened.card.lines[0];

        const { invalid } = manualView(
            play(opened, { type: 'cell', row: key, hole: 2, value: 16 }),
        );

        expect(invalid).toEqual(new Set([`${key}:2`]));
    });
});

describe('formReducer, duplicate warning', () => {
    const warned = () =>
        play(referenceForm(), { type: 'duplicateFound', roundId: ROUND });

    it('keeps the duplicate found by the server, even when a cell is left', () => {
        const state = warned();

        expect(state.duplicateOf).toBe(ROUND);
        expect(play(state, { type: 'leave', cell: 'par:1' }).duplicateOf).toBe(
            ROUND,
        );
    });

    it('forgets the duplicate once dismissed', () => {
        expect(
            play(warned(), { type: 'duplicateDismissed' }).duplicateOf,
        ).toBeNull();
    });

    // One edit per type of EditorAction, on the line `key`: a new type does not
    // compile until it is here.
    const EDITS: Record<EditorAction['type'], (key: string) => EditorAction> = {
        field: () => ({ type: 'field', field: 'tees', value: 'Blue' }),
        cell: (key) => ({ type: 'cell', row: key, hole: 1, value: 4 }),
        total: (key) => ({
            type: 'total',
            row: key,
            column: 'total',
            value: 71,
        }),
        associate: (key) => ({ type: 'associate', key, playerId: SEAN }),
        addLine: () => ({ type: 'addLine' }),
        removeLine: (key) => ({ type: 'removeLine', key }),
        course: () => ({ type: 'course', course: BETHPAGE }),
    };

    it.each(Object.entries(EDITS))(
        'clears the duplicate on « %s »',
        (_, edit) => {
            const state = warned();

            expect(
                play(state, edit(state.card.lines[0].key)).duplicateOf,
            ).toBeNull();
        },
    );
});

describe('formReducer, lines of players', () => {
    it('stops at 4 lines', () => {
        const four = play(
            referenceForm(),
            { type: 'addLine' },
            { type: 'addLine' },
        );

        expect(four.card.lines).toHaveLength(4);
        expect(play(four, { type: 'addLine' }).card.lines).toHaveLength(4);
    });

    it('keeps the only line', () => {
        const opened = manualEntry();
        const { key } = opened.card.lines[0];

        const { card } = play(opened, { type: 'removeLine', key });

        expect(card.lines.map((line) => line.key)).toEqual([key]);
    });
});

describe('formReducer, totals read on the card', () => {
    const readForm = () =>
        openForm(
            cardEditorState({
                ...REFERENCE_CARD,
                lines: [
                    {
                        playerId: GAB,
                        strokes: GAB_STROKES,
                        totals: { out: 38, in: 34, total: 72 },
                    },
                    { playerId: MANU, strokes: MANU_STROKES },
                ],
            }),
        );

    it.each([
        {
            title: 'corrects TOT on the line edited and on no other',
            position: 0,
            totals: [{ out: 38, in: 34, total: 71 }, undefined],
        },
        {
            title: 'has no effect on a line without read totals',
            position: 1,
            totals: [{ out: 38, in: 34, total: 72 }, undefined],
        },
    ])('$title', ({ position, totals }) => {
        const opened = readForm();

        const { card } = play(opened, {
            type: 'total',
            row: opened.card.lines[position].key,
            column: 'total',
            value: 71,
        });

        expect(card.lines.map((line) => line.totals)).toEqual(totals);
    });
});

describe('formReducer, known course', () => {
    it('fills the course, tees, pars, indexes and distances, and keeps the date and the scores', () => {
        const opened = openForm(
            cardEditorState({
                ...emptyEditorState('2026-10-17'),
                lines: REFERENCE_CARD.lines,
            }),
        );

        const { roundCard } = manualView(
            play(opened, { type: 'course', course: BETHPAGE }),
        );

        expect(roundCard).toEqual(REFERENCE_CARD);
    });
});

describe('formView, card sent', () => {
    it('sends the card as opened, without the key of the lines', () => {
        expect(manualView(referenceForm()).roundCard).toEqual(REFERENCE_CARD);
    });
});

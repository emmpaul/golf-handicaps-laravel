import { describe, expect, it } from 'vite-plus/test';

import {
    listReducer,
    listView,
    openList,
} from '@/components/courses/list-state';
import type { ListGesture, ListState } from '@/components/courses/list-state';
import {
    bethpage,
    course,
    notFound,
    numbered,
    paynesLatest,
} from '@/tests/courses';
import type { CourseWithLookup } from '@/pages/courses/index';

// Spec course-ratings « Ouverture de la ligne d'un parcours », « Focus d'une
// ligne refermée », « Ligne en attente de réponse », « Tri des parcours
// confirmés », « Recherche dans la page Parcours », « Pagination des parcours
// confirmés », « Page affichée et parcours ouvert » and design D1, D3 and D5 of
// unify-courses-list-state: the rules of the list, without a render. The real
// focus, the disabled buttons and the fields kept are in courses.test.tsx.
// Mutations:
// - `open`, or `held`, kept when its course left the group → « does not open by
//   itself » goes red for that row;
// - the page not back to 1 after `search`, or after `sort` → « comes back to the
//   first page » goes red for that gesture;
// - `open` or `held` kept by `search`, `sort` or `turn` → « closes every row »
//   goes red for that gesture;
// - the page only kept within the last one, without following the open row →
//   « follows the open course » goes red;
// - the page followed but not kept in `page` → « stays on page 3 » goes red;
// - the page not brought back within the last one → « gives back the first
//   page » goes red;
// - « À régler » cut in pages, or sorted like « Confirmés » → its test of 11
//   courses, or of the three sorts, goes red;
// - `held` ignored by the view → « keeps the refused row » goes red;
// - the guard on the waiting row dropped → « does not close a waiting row »
//   goes red;
// - every outcome takes the row out of `held` → the two « keeps both rows »
//   go red;
// - `left` treated like the others → « changes nothing » goes red;
// - `waiting` forgotten with a course that changes group → the removed rating
//   test asks for no focus and goes red;
// - an answered row looked for among the open rows only → the relaunch test
//   goes red;
// - the title asked for each time a row closes → « asks for no focus » goes red;
// - `focus` rebuilt by `receive`, or the same object at each `turn` → « asks
//   once per page turned » goes red.

const BETHPAGE = 'BETHPAGE BLACK / Red';
const PAYNES = 'PAYNES VALLEY / Blue';
const CALA = 'CALA NOVA / White';

/**
 * CALA NOVA in « À régler » and 25 confirmed courses. « Difficulté » gives
 * BETHPAGE BLACK (144), PAYNES VALLEY (130), then COURSE 23 (127) to 01 (105).
 */
const COURSES = [bethpage, notFound, ...numbered, paynesLatest];

/** The same list, one of its courses changed. */
const withCourse = (
    changed: CourseWithLookup,
    overrides: Partial<CourseWithLookup>,
) =>
    COURSES.map((known) =>
        known === changed ? { ...known, ...overrides } : known,
    );

const play = (state: ListState, ...gestures: ListGesture[]) =>
    gestures.reduce(listReducer, state);

type Group = keyof ReturnType<typeof listView>;

/** The rows on screen of a group, « COURSE 05 / White ». */
const shown = (state: ListState, group: Group) =>
    listView(state)[group].rows.map(
        ({ course: { courseName, tees } }) => `${courseName} / ${tees}`,
    );

const allRows = (state: ListState) => {
    const { toSettle, confirmed } = listView(state);

    return [...toSettle.rows, ...confirmed.rows];
};

const openRows = (state: ListState) =>
    allRows(state)
        .filter(({ open }) => open)
        .map(({ course: { courseName, tees } }) => `${courseName} / ${tees}`);

/** The row on screen of a course, as the page gives it back in a gesture. */
function rowOf(state: ListState, label: string): string {
    const found = allRows(state).find(
        ({ course: { courseName, tees } }) =>
            `${courseName} / ${tees}` === label,
    );

    if (!found) {
        throw new Error(`${label} is not on screen`);
    }

    return found.id;
}

const touch = (state: ListState, label: string) =>
    play(state, { type: 'toggle', row: rowOf(state, label) });

const send = (state: ListState, label: string) =>
    play(state, { type: 'send', row: rowOf(state, label) });

/** An accepted write: the courses of the answer come before its outcome. */
const accept = (state: ListState, courses: readonly CourseWithLookup[]) =>
    play(
        state,
        { type: 'receive', courses },
        { type: 'settle', outcome: 'accepted' },
    );

/** Opens a row, sends it, and gets a refusal. */
const refused = (state: ListState, label: string) =>
    play(send(touch(state, label), label), {
        type: 'settle',
        outcome: 'refused',
    });

/** BETHPAGE BLACK open, then corrected from 144 to 100, the lowest of the 25. */
const corrected = () =>
    accept(
        send(touch(openList(COURSES), BETHPAGE), BETHPAGE),
        withCourse(bethpage, { slope: 100 }),
    );

const LAST_PAGE = [
    'COURSE 04 / White',
    'COURSE 03 / White',
    'COURSE 02 / White',
    'COURSE 01 / White',
    BETHPAGE,
];

const WITHOUT_RATING = {
    status: 'manual',
    label: 'Saisie manuelle',
    ratingT: null,
    slope: null,
} as const;

describe('listReducer, rows', () => {
    it.each([
        { row: 'open', open: () => touch(openList(COURSES), BETHPAGE) },
        { row: 'refused', open: () => refused(openList(COURSES), BETHPAGE) },
    ])(
        'does not open by itself the $row row whose course left the group and came back',
        ({ open }) => {
            const opened = open();
            expect(openRows(opened)).toEqual([BETHPAGE]);

            const left = play(opened, {
                type: 'receive',
                courses: withCourse(bethpage, { status: 'proposed' }),
            });
            expect(shown(left, 'toSettle')).toEqual([BETHPAGE, CALA]);
            expect(openRows(left)).toEqual([]);

            const back = play(left, { type: 'receive', courses: COURSES });
            expect(shown(back, 'toSettle')).toEqual([CALA]);
            expect(openRows(back)).toEqual([]);
        },
    );

    it.each<{ gesture: ListGesture }>([
        { gesture: { type: 'search', query: 'a' } },
        { gesture: { type: 'sort', sort: 'name' } },
        { gesture: { type: 'turn', page: 2 } },
    ])('closes every row after « $gesture.type »', ({ gesture }) => {
        const both = touch(refused(openList(COURSES), BETHPAGE), PAYNES);
        expect(openRows(both)).toEqual([BETHPAGE, PAYNES]);

        const after = play(both, gesture);

        expect(after.open).toBeNull();
        expect(after.held).toEqual([]);
        expect(openRows(after)).toEqual([]);
    });

    it('does not close a waiting row, and opens another one beside it', () => {
        const waiting = send(touch(openList(COURSES), BETHPAGE), BETHPAGE);

        expect(touch(waiting, BETHPAGE)).toBe(waiting);
        expect(openRows(touch(waiting, PAYNES))).toEqual([BETHPAGE, PAYNES]);
    });
});

describe('listReducer, outcome of a write', () => {
    /** PAYNES VALLEY opened while BETHPAGE BLACK waits for its answer. */
    const waiting = () =>
        touch(send(touch(openList(COURSES), BETHPAGE), BETHPAGE), PAYNES);

    it('leaves the other row alone open once accepted, and asks for the title', () => {
        const after = play(waiting(), { type: 'settle', outcome: 'accepted' });

        expect(openRows(after)).toEqual([PAYNES]);
        expect(after.focus).toEqual({ on: 'title' });
    });

    it.each(['refused', 'unanswered'] as const)(
        'keeps both rows open once %s, without asking for the focus',
        (outcome) => {
            const after = play(waiting(), { type: 'settle', outcome });

            expect(openRows(after)).toEqual([BETHPAGE, PAYNES]);
            expect(after.focus).toBeNull();
        },
    );

    it('changes nothing when the answer opens another page', () => {
        const before = waiting();

        expect(play(before, { type: 'settle', outcome: 'left' })).toBe(before);
    });
});

describe('listReducer, page', () => {
    it.each<{ gesture: ListGesture; count: number }>([
        { gesture: { type: 'search', query: 'w' }, count: 23 },
        { gesture: { type: 'sort', sort: 'name' }, count: 25 },
    ])(
        'comes back to the first page of $count after « $gesture.type »',
        ({ gesture, count }) => {
            const last = play(openList(COURSES), { type: 'turn', page: 3 });
            expect(last.page).toBe(3);

            const after = play(last, gesture);

            expect(after.page).toBe(1);
            expect(listView(after).confirmed.count).toBe(count);
            expect(shown(after, 'confirmed')).toHaveLength(10);
        },
    );

    it('follows the open course corrected from 144 to 100, to page 3', () => {
        const after = corrected();

        expect(after.page).toBe(3);
        expect(shown(after, 'confirmed')).toEqual(LAST_PAGE);
        expect(openRows(after)).toEqual([BETHPAGE]);
        expect(after.focus).toBeNull();
    });

    it.each([
        { gesture: 'the followed row closes', touched: BETHPAGE, open: [] },
        {
            gesture: 'a row of « À régler » opens',
            touched: CALA,
            open: [CALA],
        },
    ])('stays on page 3 when $gesture', ({ touched, open }) => {
        const after = touch(corrected(), touched);

        expect(openRows(after)).toEqual(open);
        expect(after.page).toBe(3);
        expect(shown(after, 'confirmed')).toEqual(LAST_PAGE);
    });

    it('turns to page 2 from the page followed, every row closed', () => {
        const after = play(corrected(), { type: 'turn', page: 2 });

        expect(after.page).toBe(2);
        expect(shown(after, 'confirmed')).toHaveLength(10);
        expect(openRows(after)).toEqual([]);
    });

    it('stays on page 3 of 24 courses once the rating of the open one is removed', () => {
        const after = accept(
            send(corrected(), BETHPAGE),
            withCourse(bethpage, WITHOUT_RATING),
        );

        expect(after.page).toBe(3);
        expect(listView(after).confirmed.count).toBe(24);
        expect(shown(after, 'confirmed')).toEqual([
            'COURSE 04 / White',
            'COURSE 03 / White',
            'COURSE 02 / White',
            'COURSE 01 / White',
        ]);
        expect(shown(after, 'toSettle')).toEqual([BETHPAGE, CALA]);
        expect(openRows(after)).toEqual([]);
        expect(after.focus).toEqual({ on: 'title' });
    });

    it('gives back the first page when the second page of 11 is emptied', () => {
        const [easiest, ...others] = numbered.slice(0, 11);
        const second = play(openList([easiest, ...others]), {
            type: 'turn',
            page: 2,
        });
        expect(shown(second, 'confirmed')).toEqual(['COURSE 01 / White']);

        const after = accept(
            send(touch(second, 'COURSE 01 / White'), 'COURSE 01 / White'),
            [{ ...easiest, ...WITHOUT_RATING }, ...others],
        );

        expect(after.page).toBe(1);
        expect(shown(after, 'confirmed')).toHaveLength(10);
    });

    it('keeps the refused row above page 3 until it closes, then asks for the title', () => {
        const refusedFirst = refused(openList(COURSES), BETHPAGE);
        const after = accept(
            send(touch(refusedFirst, PAYNES), PAYNES),
            withCourse(paynesLatest, { slope: 100 }),
        );
        const five = [
            'COURSE 04 / White',
            'COURSE 03 / White',
            'COURSE 02 / White',
            'COURSE 01 / White',
            PAYNES,
        ];

        expect(after.page).toBe(3);
        expect(shown(after, 'confirmed')).toEqual([BETHPAGE, ...five]);
        expect(openRows(after)).toEqual([BETHPAGE, PAYNES]);
        expect(after.focus).toBeNull();

        const closed = touch(after, BETHPAGE);

        expect(closed.page).toBe(3);
        expect(shown(closed, 'confirmed')).toEqual(five);
        expect(closed.focus).toEqual({ on: 'title' });
    });
});

describe('listView, « À régler »', () => {
    it('never cuts its 11 courses in pages', () => {
        const state = openList(
            Array.from({ length: 11 }, (_, index) =>
                course(`COURSE ${index + 1}`, 'White'),
            ),
        );

        expect(listView(state).toSettle.count).toBe(11);
        expect(shown(state, 'toSettle')).toHaveLength(11);
    });

    it.each(['difficulty', 'recent', 'name'] as const)(
        'stays by name under the sort « %s »',
        (sort) => {
            const relaunched = { status: 'proposed', ratingT: 700 } as const;
            const state = openList([
                bethpage,
                course('CALA NOVA', 'White', {
                    ...relaunched,
                    slope: 110,
                    lastPlayedOn: '2026-01-04',
                }),
                course('SANCTUARY COVE', 'Blue', {
                    ...relaunched,
                    slope: 140,
                    lastPlayedOn: '2026-12-20',
                }),
            ]);

            expect(
                shown(play(state, { type: 'sort', sort }), 'toSettle'),
            ).toEqual([CALA, 'SANCTUARY COVE / Blue']);
        },
    );
});

describe('listReducer, focus asked for', () => {
    // The place of the SGT course goes with the relaunch, and the row with it.
    it('asks for the title when a relaunch takes its row out of the search', () => {
        const proposed = course('BETHPAGE BLACK', 'Red', {
            status: 'proposed',
            sgtCourseLocation: 'Farmingdale, NY',
        });
        const searched = play(openList([proposed, notFound]), {
            type: 'search',
            query: 'farmingdale',
        });

        const after = accept(send(touch(searched, BETHPAGE), BETHPAGE), [
            { ...proposed, status: 'pending', sgtCourseLocation: null },
            notFound,
        ]);

        expect(listView(after).toSettle.count).toBe(0);
        expect(after.focus).toEqual({ on: 'title' });
    });

    it('asks for no focus when a closed row stays on the page', () => {
        const after = touch(touch(openList(COURSES), BETHPAGE), BETHPAGE);

        expect(openRows(after)).toEqual([]);
        expect(after.focus).toBeNull();
    });

    it('asks once per page turned, whatever the page receives meanwhile', () => {
        const turned = play(openList(COURSES), { type: 'turn', page: 2 });
        expect(turned.focus).toEqual({ on: 'confirmed' });

        const received = play(turned, {
            type: 'receive',
            courses: [...COURSES],
        });
        expect(received.focus).toBe(turned.focus);

        const again = play(received, { type: 'turn', page: 3 });
        expect(again.focus).toEqual({ on: 'confirmed' });
        expect(again.focus).not.toBe(turned.focus);
    });
});

import { STROKE_INDEXES } from '@/tests/reference-round';
import type { CourseWithLookup } from '@/pages/courses/index';

// The courses of the Courses page, as CourseOverview sends them, shared by the
// tests of the page and by those of the state of its list. Hand-written
// literals; a course that only one file needs stays in that file.

export const BETHPAGE_ID = '0190a6b2-7c3e-7000-8000-0000000000d1';
export const PAYNES_ID = '0190a6b2-7c3e-7000-8000-0000000000d2';
const CALA_ID = '0190a6b2-7c3e-7000-8000-0000000000d5';

/** A course without row of course_ratings: no lookup, no SGT course. */
export function course(
    courseName: string,
    tees: string,
    overrides: Partial<CourseWithLookup> = {},
): CourseWithLookup {
    return {
        courseName,
        tees,
        par: 71,
        ratingT: null,
        slope: null,
        strokeIndexes: STROKE_INDEXES,
        roundCount: 1,
        lastPlayedOn: '2026-10-17',
        id: null,
        status: null,
        label: null,
        note: null,
        source: null,
        sgtCourseName: null,
        sgtCourseLocation: null,
        proposal: null,
        teesRead: [],
        candidates: [],
        scorecardUrl: null,
        courseViewUrl: null,
        ...overrides,
    };
}

/** BETHPAGE BLACK / Red, confirmed by hand at 71,4 / 144. */
export const bethpage = course('BETHPAGE BLACK', 'Red', {
    id: BETHPAGE_ID,
    status: 'confirmed',
    label: 'Confirmé',
    ratingT: 714,
    slope: 144,
    source: 'manual',
    roundCount: 3,
});

export const confirmed = course('PAYNES VALLEY', 'Blue', {
    id: PAYNES_ID,
    par: 72,
    status: 'confirmed',
    label: 'Confirmé',
    ratingT: 714,
    slope: 144,
    source: 'sgt',
});
export const failed = course('PAYNES VALLEY', 'Blue', {
    id: PAYNES_ID,
    par: 72,
    status: 'failed',
    label: 'Recherche échouée',
    note: 'SGT injoignable',
});
export const notFound = course('CALA NOVA', 'White', {
    id: CALA_ID,
    par: 72,
    status: 'not_found',
    label: 'Introuvable sur SGT',
});

/** PAYNES VALLEY / Blue with a proposal at 72,0 / 130, then once confirmed. */
export const paynesProposed: CourseWithLookup = {
    ...failed,
    status: 'proposed',
    label: 'Proposition à confirmer',
    note: null,
    proposal: { name: 'Blue', ratingT: 720, slope: 130 },
};
export const paynesConfirmed: CourseWithLookup = {
    ...confirmed,
    ratingT: 720,
    slope: 130,
};

/** COURSE 01 to COURSE 23, White: the higher the number, the harder and the longer ago. */
export const numbered = Array.from({ length: 23 }, (_, index) =>
    course(`COURSE ${String(index + 1).padStart(2, '0')}`, 'White', {
        status: 'confirmed',
        label: 'Confirmé',
        ratingT: 700,
        slope: 105 + index,
        lastPlayedOn: `2026-03-${String(28 - index).padStart(2, '0')}`,
    }),
);

export const paynesLatest: CourseWithLookup = {
    ...paynesConfirmed,
    lastPlayedOn: '2026-12-20',
};

/**
 * 25 confirmed courses, by name as the server sends them. « Difficulté » gives
 * BETHPAGE BLACK (144), PAYNES VALLEY (130), then COURSE 23 (127) to 01 (105).
 */
export const twentyFive = [bethpage, ...numbered, paynesLatest];

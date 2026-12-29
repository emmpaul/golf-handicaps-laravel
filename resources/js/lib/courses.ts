import type { CourseWithLookup } from '@/pages/courses/index';

/**
 * Groups, search, sort, average slope and pages of the Courses page (spec
 * `course-ratings`, design D1 and D2 of redesign-courses-page), computed in the
 * browser from the list the server sends, sorted by name then tees.
 */

/** « Difficulté », « Récents » and « Nom ». */
export type CourseSort = 'difficulty' | 'recent' | 'name';

/** « BETHPAGE BLACK / Red »: a course and its tees. */
export const courseLabel = ({
    courseName,
    tees,
}: {
    courseName: string;
    tees: string;
}) => `${courseName} / ${tees}`;

/** Confirmed courses shown on one page. */
export const PER_PAGE = 10;

/**
 * True for a course of « Confirmés ». Every other one is « À régler »: a
 * relaunched course that keeps its rating, or a course without row.
 */
export function isConfirmed({
    status,
    ratingT,
    slope,
}: Pick<CourseWithLookup, 'status' | 'ratingT' | 'slope'>): boolean {
    return status === 'confirmed' && ratingT !== null && slope !== null;
}

/** Text compared by the search: no accents, no capitals, straight apostrophes. */
const comparable = (text: string) =>
    text
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replaceAll('’', "'");

/**
 * True when each word of `query` is in the name, the tees, the SGT name or the
 * SGT place of the course. An empty query keeps every course.
 */
export function matchesSearch(
    course: Pick<
        CourseWithLookup,
        'courseName' | 'tees' | 'sgtCourseName' | 'sgtCourseLocation'
    >,
    query: string,
): boolean {
    const text = comparable(
        [
            course.courseName,
            course.tees,
            course.sgtCourseName,
            course.sgtCourseLocation,
        ].join(' '),
    );

    return comparable(query)
        .split(/\s+/)
        .every((word) => text.includes(word));
}

type SortedCourse = Pick<
    CourseWithLookup,
    'ratingT' | 'slope' | 'lastPlayedOn'
>;

/** The hardest first: the highest slope, then the highest rating. */
const byDifficulty = (a: SortedCourse, b: SortedCourse) =>
    (b.slope ?? 0) - (a.slope ?? 0) || (b.ratingT ?? 0) - (a.ratingT ?? 0);

/** The latest round first; `yyyy-mm-dd` dates compare as text. */
const byLastRound = (a: SortedCourse, b: SortedCourse) =>
    b.lastPlayedOn.localeCompare(a.lastPlayedOn);

/**
 * A sorted copy of `courses`. Equal courses keep the order received, by name
 * then tees, which is also the order of « Nom ».
 */
export function sortCourses<T extends SortedCourse>(
    courses: readonly T[],
    sort: CourseSort,
): T[] {
    switch (sort) {
        case 'difficulty':
            return [...courses].sort(byDifficulty);
        case 'recent':
            return [...courses].sort(byLastRound);
        case 'name':
            return [...courses];
    }
}

/**
 * Average slope of the courses that have a rating, rounded to the integer;
 * `null` when none has one.
 */
export function averageSlope(
    courses: readonly Pick<CourseWithLookup, 'slope'>[],
): number | null {
    const slopes = courses.flatMap(({ slope }) =>
        slope === null ? [] : [slope],
    );

    return slopes.length === 0
        ? null
        : Math.round(
              slopes.reduce((sum, slope) => sum + slope, 0) / slopes.length,
          );
}

/** Page, from 1, of the confirmed course at `index`, from 0, in the sorted list. */
export function pageOf(index: number): number {
    return Math.floor(index / PER_PAGE) + 1;
}

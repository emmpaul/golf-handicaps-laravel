import { describe, expect, it } from 'vite-plus/test';
import {
    averageSlope,
    isConfirmed,
    matchesSearch,
    pageOf,
    sortCourses,
} from '@/lib/courses';

// Spec course-ratings « Groupes de la page Parcours », « Slope moyen des
// parcours », « Tri des parcours confirmés », « Recherche dans la page
// Parcours » and « Pagination des parcours confirmés » (design D2).
//
// Mutations that turn these tests red:
// - `some` instead of `every` in matchesSearch: « blue pay » also finds
//   PAYNES VALLEY / White and HUNTERS POINT / Blue;
// - rating ignored when two slopes are equal: ROYAL NEW KENT, received first,
//   stays ahead of CALANOVA GOLF CLUB;
// - a course without rating counted as 0 in averageSlope: 99 instead of 132;
// - Math.floor instead of Math.round in averageSlope: 131 instead of 132;
// - the received list sorted in place: its order changes;
// - a kept rating enough to be confirmed: the relaunched course is confirmed;
// - pageOf counted from the rank 1: the tenth course falls on page 2.

const searched = (
    courseName: string,
    tees: string,
    sgtCourseName: string | null = null,
    sgtCourseLocation: string | null = null,
) => ({ courseName, tees, sgtCourseName, sgtCourseLocation });

const memphremagog = searched(
    'MEMPHREMAGOG GOLF CLUB',
    'Green',
    'Memphremagog',
    'Magog, Quebec, Canada',
);
const bethpage = searched(
    'BETHPAGE BLACK',
    'Red',
    'Bethpage Black',
    'Farmingdale, NY',
);
const paynesBlue = searched('PAYNES VALLEY', 'Blue');
const paynesWhite = searched('PAYNES VALLEY', 'White');
const huntersBlue = searched('HUNTERS POINT', 'Blue');
const oise = searched("L'OISE", 'White');
const sanctuary = searched('SANCTUARY COVE', 'Blue', 'The Pines');

const known = [
    bethpage,
    huntersBlue,
    oise,
    memphremagog,
    paynesBlue,
    paynesWhite,
    sanctuary,
];

const found = (query: string) =>
    known.filter((course) => matchesSearch(course, query));

describe('matchesSearch', () => {
    it.each([
        ['an accent, in the SGT place', 'québec', [memphremagog]],
        ['two words, in the tees and the name', 'blue pay', [paynesBlue]],
        ['a typographic apostrophe', 'l’oise', [oise]],
        ['the SGT name', 'pines', [sanctuary]],
        ['spaces around the word', '  oise ', [oise]],
        ['no course', 'zzz', []],
    ])('finds by %s', (_, query, expected) => {
        expect(found(query)).toEqual(expected);
    });

    it.each(['', '   '])('keeps every course for « %s »', (query) => {
        expect(found(query)).toEqual(known);
    });

    it('ignores the accents and the apostrophe of the course too', () => {
        const course = searched('GOLF DE L’ÉTÉ', 'Blue');

        expect(matchesSearch(course, "l'ete")).toBe(true);
    });
});

describe('sortCourses', () => {
    const royal = {
        courseName: 'ROYAL NEW KENT',
        ratingT: 678,
        slope: 134,
        lastPlayedOn: '2026-10-17',
    };
    const calanova = {
        courseName: 'CALANOVA GOLF CLUB',
        ratingT: 708,
        slope: 134,
        lastPlayedOn: '2026-03-02',
    };
    const tualatin = {
        courseName: 'TUALATIN COUNTRY CLUB',
        ratingT: 678,
        slope: 134,
        lastPlayedOn: '2026-12-20',
    };
    const black = {
        courseName: 'BETHPAGE BLACK',
        ratingT: 714,
        slope: 144,
        lastPlayedOn: '2026-10-17',
    };
    const received = [royal, calanova, tualatin, black];

    it('puts the highest slope first, then the highest rating, then the received order', () => {
        expect(sortCourses(received, 'difficulty')).toEqual([
            black,
            calanova,
            royal,
            tualatin,
        ]);
    });

    it('puts the latest round first, then the received order', () => {
        expect(sortCourses(received, 'recent')).toEqual([
            tualatin,
            royal,
            black,
            calanova,
        ]);
    });

    it('keeps the order of the server by name', () => {
        expect(sortCourses(received, 'name')).toEqual([
            royal,
            calanova,
            tualatin,
            black,
        ]);
    });

    it('leaves the received list as it is', () => {
        const list = [royal, calanova, tualatin, black];

        sortCourses(list, 'difficulty');

        expect(list).toEqual([royal, calanova, tualatin, black]);
    });
});

describe('averageSlope', () => {
    it('rounds the average of the courses that have a rating', () => {
        expect(
            averageSlope([
                { slope: 144 },
                { slope: 131 },
                { slope: 120 },
                { slope: null },
            ]),
        ).toBe(132);
    });

    it('gives null without any rating', () => {
        expect(averageSlope([{ slope: null }])).toBeNull();
    });
});

describe('isConfirmed', () => {
    it('accepts a confirmed course with its rating', () => {
        expect(
            isConfirmed({ status: 'confirmed', ratingT: 714, slope: 144 }),
        ).toBe(true);
    });

    it.each([
        [
            'relaunched with its rating kept',
            { status: 'pending', ratingT: 714, slope: 144 } as const,
        ],
        ['without row', { status: null, ratingT: null, slope: null }],
        [
            'confirmed without rating',
            { status: 'confirmed', ratingT: null, slope: null } as const,
        ],
    ])('leaves a course %s to settle', (_, course) => {
        expect(isConfirmed(course)).toBe(false);
    });
});

describe('pageOf', () => {
    it.each([
        [0, 1],
        [9, 1],
        [10, 2],
        [24, 3],
    ])('puts the course at index %i on page %i', (index, page) => {
        expect(pageOf(index)).toBe(page);
    });
});

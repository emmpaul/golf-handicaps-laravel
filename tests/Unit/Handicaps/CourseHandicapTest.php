<?php

/*
 * Port of the courseHandicap cases of tests/domain/strokes.test.ts of the Next.js application
 * that have a rating. tests/fixtures/course-handicap.json is shared with
 * resources/js/lib/strokes.test.ts: a gap between the PHP and TypeScript formulas turns one of
 * the two red (design D5 of home-and-match-strokes).
 *
 * Mutations that turn these tests red:
 * - (ratingT − par × 10) removed from courseHandicap(): 10, 174 and −20 give 1, 22 and −3 on
 *   71,4 / 144;
 * - courseHandicap() rounded up (ceil): 100 gives 14 instead of 13 on 71,4 / 144.
 */

use App\Domain\Handicaps\RatedCourse;
use App\Domain\Handicaps\Whs;

/**
 * The courseHandicap cases of the shared table that have a rating, as Pest data sets. The cases
 * without one are for TypeScript only.
 *
 * @return list<array{indexT: int, course: array{ratingT: int, slope: int, par: int}, expected: int}>
 */
function ratedCourseHandicapCases(): array
{
    /** @var array{courseHandicap: list<array{indexT: int, course: array{ratingT: int, slope: int, par: int}|null, expected: int}>} $fixture */
    $fixture = json_decode((string) file_get_contents(__DIR__.'/../../fixtures/course-handicap.json'), true, flags: JSON_THROW_ON_ERROR);

    return array_values(array_filter($fixture['courseHandicap'], fn (array $case): bool => $case['course'] !== null));
}

test('the shared table has four cases with a rating', function () {
    expect(ratedCourseHandicapCases())->toHaveCount(4);
});

test('the course handicap with the rating', function (int $indexT, array $course, int $expected) {
    $rated = new RatedCourse($course['ratingT'], $course['slope'], $course['par']);

    expect(Whs::courseHandicap($indexT, $rated))->toBe($expected);
})->with(ratedCourseHandicapCases());

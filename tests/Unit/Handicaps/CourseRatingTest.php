<?php

/*
 * Spec rounds « Rating affichée sur le round », « Handicap de jeu d'un round »; design D1 of
 * single-net-computation.
 *
 * Mutations that turn these tests red:
 * - the par given as is, without × 10, in fallback(): 71 instead of 710;
 * - the two values swapped in confirmed(): 144 and 714.
 */

use App\Domain\Handicaps\CourseRating;

test('the confirmed rating holds the two values read, and is null without them', function () {
    expect(CourseRating::confirmed(714, 144))->toEqual(new CourseRating(714, 144))
        ->and(CourseRating::confirmed(null, null))->toBeNull();
});

test('the fallback of a par 71 is 71,0 and slope 113', function () {
    expect(CourseRating::fallback(71))->toEqual(new CourseRating(710, 113));
});

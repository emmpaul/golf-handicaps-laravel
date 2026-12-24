<?php

/*
 * Spec rounds, « Parcours connus », and spec course-ratings: two rounds are on the same course
 * when their course and tees are equal without case nor surrounding spaces; design D1 and D6 of
 * single-course-match-and-round-order. The reads that use the rule only prove that they do.
 *
 * Mutations that turn these tests red:
 * - lower() removed from the key: « bethpage black / RED » no longer finds BETHPAGE BLACK / Red;
 * - trim() removed from the key: the row «  Bethpage Black  / red  » is no longer found;
 * - the tees left out of the key: BETHPAGE BLACK / Blue finds BETHPAGE BLACK / Red, and the round
 *   on the Gold tees reads the rating of the Red ones;
 * - a filter on status = 'confirmed' in the join: the relaunched row, pending with its rating
 *   72,0 / 130 still applied, reads null.
 */

use App\Domain\CourseMatch;
use App\Domain\Courses\CourseRatingStatus;
use App\Models\CourseRating;
use App\Models\Round;
use Illuminate\Support\Facades\DB;

/**
 * Creates a row of $table on this course and tees.
 *
 * @param  'rounds'|'course_ratings'  $table
 */
function courseRow(string $table, string $courseName, string $tees): string
{
    $factory = $table === 'rounds' ? Round::factory() : CourseRating::factory();

    return $factory->create(['course_name' => $courseName, 'tees' => $tees])->id;
}

/**
 * The rating and slope that each round reads through the join.
 *
 * @return list<array{int|null, int|null}>
 */
function ratingsReadByRounds(): array
{
    return Round::query()
        ->toBase()
        ->leftJoin('course_ratings', CourseMatch::ratingOfRound(...))
        ->get(['course_ratings.rating_t', 'course_ratings.slope'])
        ->map(fn (object $row): array => [$row->rating_t, $row->slope])
        ->all();
}

test('a course is found whatever its case and the spaces around it', function (string $table, array $saved, array $asked) {
    $id = courseRow($table, ...$saved);

    $found = DB::table($table)->tap(CourseMatch::on($table, ...$asked))->pluck('id')->all();

    expect($found)->toBe([$id]);
})->with(['rounds', 'course_ratings'])->with([
    'asked in another case with spaces' => [['BETHPAGE BLACK', 'Red'], [' bethpage black ', 'RED']],
    'saved in another case with spaces' => [[' Bethpage Black ', 'red '], ['BETHPAGE BLACK', 'Red']],
    'accented capital' => [['LE GÉANT', 'Red'], ['le géant', 'Red']],
]);

test('other tees or another course are not found', function (string $table, array $asked) {
    courseRow($table, 'BETHPAGE BLACK', 'Red');

    $found = DB::table($table)->tap(CourseMatch::on($table, ...$asked))->pluck('id')->all();

    expect($found)->toBe([]);
})->with(['rounds', 'course_ratings'])->with([
    'other tees' => [['BETHPAGE BLACK', 'Blue']],
    'another course' => [['PAYNES VALLEY', 'Red']],
]);

test('a round reads the rating of its course and tees, written in another case', function () {
    CourseRating::factory()->bethpageRed()->create();
    courseRow('rounds', 'Bethpage Black', 'RED');

    expect(ratingsReadByRounds())->toBe([[714, 144]]);
});

test('a round on tees without rating reads neither rating nor slope', function () {
    CourseRating::factory()->bethpageRed()->create();
    courseRow('rounds', 'BETHPAGE BLACK', 'Gold');

    expect(ratingsReadByRounds())->toBe([[null, null]]);
});

test('a round still reads the applied rating while a relaunched lookup is pending', function () {
    CourseRating::factory()->bethpageRed()->create([
        'rating_t' => 720,
        'slope' => 130,
        'status' => CourseRatingStatus::Pending,
    ]);
    courseRow('rounds', 'BETHPAGE BLACK', 'Red');

    expect(ratingsReadByRounds())->toBe([[720, 130]]);
});

test('the key gives one row per course and tees', function (array $pairs, int $expected) {
    foreach ($pairs as $pair) {
        courseRow('rounds', ...$pair);
    }
    $key = CourseMatch::key('rounds');

    $rows = Round::query()->toBase()->selectRaw("distinct on ({$key}) rounds.id")->orderByRaw($key)->get();

    expect($rows)->toHaveCount($expected);
})->with([
    'the same pair in another case' => [[['BETHPAGE BLACK', 'Red'], ['bethpage black', 'red ']], 1],
    'with other tees' => [[['BETHPAGE BLACK', 'Red'], ['bethpage black', 'red '], ['BETHPAGE BLACK', 'Blue']], 2],
]);

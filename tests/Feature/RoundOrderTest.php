<?php

/*
 * Spec rounds, « Liste des rounds », and spec handicap-index: the rounds are ordered by date of
 * play, then by date of saving, then by id; design D2 and D6 of
 * single-course-match-and-round-order. The reads that use the order only prove that they do.
 *
 * Mutations that turn these tests red:
 * - rounds.played_on left out of the order: the round of 2026-10-10, saved last, comes as the
 *   latest one;
 * - rounds.created_at left out: of the two rounds of 2026-10-17, the one saved in the evening, of
 *   the smaller id, comes as the oldest one;
 * - rounds.id left out: the two rounds of 2026-10-24, saved at the same instant, come in the order
 *   of their insertion in both directions.
 */

use App\Domain\RoundOrder;
use App\Models\Round;

beforeEach(function () {
    // [course name, id, date of play, date of saving], inserted in neither of the two orders.
    foreach ([
        ['17 evening', '00000000-0000-4000-8000-000000000001', '2026-10-17', '2026-10-17 22:00:00'],
        ['24 smaller id', '00000000-0000-4000-8000-000000000002', '2026-10-24', '2026-10-24 20:00:00'],
        ['10 saved last', '00000000-0000-4000-8000-000000000003', '2026-10-10', '2026-10-30 20:00:00'],
        ['24 greater id', '00000000-0000-4000-8000-000000000004', '2026-10-24', '2026-10-24 20:00:00'],
        ['17 morning', '00000000-0000-4000-8000-000000000005', '2026-10-17', '2026-10-17 14:00:00'],
    ] as [$courseName, $id, $playedOn, $createdAt]) {
        Round::factory()->create([
            'id' => $id,
            'course_name' => $courseName,
            'played_on' => $playedOn,
            'created_at' => $createdAt,
        ]);
    }
});

test('the latest round comes first by date of play, date of saving then id', function () {
    expect(Round::query()->tap(RoundOrder::latestFirst(...))->pluck('course_name')->all())->toBe([
        '24 greater id',
        '24 smaller id',
        '17 evening',
        '17 morning',
        '10 saved last',
    ]);
});

test('the oldest round comes first by date of play, date of saving then id', function () {
    expect(Round::query()->tap(RoundOrder::oldestFirst(...))->pluck('course_name')->all())->toBe([
        '10 saved last',
        '17 morning',
        '17 evening',
        '24 smaller id',
        '24 greater id',
    ]);
});

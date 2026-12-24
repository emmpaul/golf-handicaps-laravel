<?php

/*
 * Port of the rankNet cases of tests/server/rounds/leaderboard.test.ts of the Next.js
 * application.
 *
 * Mutations that turn these tests red:
 * - a dense rank (1, 2, 2, 3): the player after two tied seconds is 3rd instead of 4th;
 * - net = gross + handicap: Gab and Manu are at 73 and 105 net, the plus player at −1,6 who
 *   plays 70 at 68 instead of 72;
 * - a player without index ranked (handicap 0): the player at 80 gets a net of 80 and rank 3;
 * - the par of the first line for every line: Manu, on the par 72 of his own round, reads 23 and
 *   65 net on 71,4 / 144 instead of 22 and 66; taken in the fallback only, he reads 16 and 72 net
 *   without a rating instead of 17 and 71.
 */

use App\Domain\Handicaps\CourseRating;
use App\Domain\Handicaps\NetEntry;
use App\Domain\Handicaps\NetRanking;
use App\Domain\Handicaps\RankedNet;

test('Gab (10) and Manu (174) at 72 and 88 are tied first at 71 net; without index, not ranked', function () {
    expect(NetRanking::rank([
        new NetEntry(72, 10, 71, null),
        new NetEntry(88, 174, 71, null),
        new NetEntry(80, null, 71, null),
    ]))->toEqual([
        new RankedNet(gross: 72, indexBeforeT: 10, playingHandicap: 1, net: 71, rank: 1),
        new RankedNet(gross: 88, indexBeforeT: 174, playingHandicap: 17, net: 71, rank: 1),
        new RankedNet(gross: 80, indexBeforeT: null, playingHandicap: null, net: null, rank: null),
    ]);
});

test('Gab (10) and Manu (174) at 72 and 88 on 71,4 / 144: handicaps 2 and 23, nets 70 and 65', function () {
    expect(NetRanking::rank([
        new NetEntry(72, 10, 71, new CourseRating(714, 144)),
        new NetEntry(88, 174, 71, new CourseRating(714, 144)),
    ]))->toEqual([
        new RankedNet(gross: 72, indexBeforeT: 10, playingHandicap: 2, net: 70, rank: 2),
        new RankedNet(gross: 88, indexBeforeT: 174, playingHandicap: 23, net: 65, rank: 1),
    ]);
});

test('a plus player at −1,6 before a round without rating plays 70: handicap −2, net 72', function () {
    expect(NetRanking::rank([new NetEntry(70, -16, 71, null)]))->toEqual([
        new RankedNet(gross: 70, indexBeforeT: -16, playingHandicap: -2, net: 72, rank: 1),
    ]);
});

test('after two tied at the 2nd rank, the next player is 4th', function () {
    $ranked = NetRanking::rank([
        new NetEntry(80, 0, 71, null),
        new NetEntry(75, 50, 71, null),
        new NetEntry(72, 125, 71, null),
        new NetEntry(70, 0, 71, null),
    ]);

    expect(array_map(fn (RankedNet $entry): array => [$entry->net, $entry->rank], $ranked))
        ->toBe([[80, 4], [70, 2], [59, 1], [70, 2]]);
});

test('each line plays on the par of its own round', function (?CourseRating $rating, array $expected) {
    expect(NetRanking::rank([
        new NetEntry(74, 10, 71, $rating),
        new NetEntry(88, 174, 72, $rating),
    ]))->toEqual($expected);
})->with([
    // Gab 1,0 × 144 / 113 + 71,4 − 71 = 1,67: 2; Manu 17,4 × 144 / 113 + 71,4 − 72 = 21,57: 22.
    'rated 71,4 / 144' => [new CourseRating(714, 144), [
        new RankedNet(gross: 74, indexBeforeT: 10, playingHandicap: 2, net: 72, rank: 2),
        new RankedNet(gross: 88, indexBeforeT: 174, playingHandicap: 22, net: 66, rank: 1),
    ]],
    // Gab 1,0 + 71 − 71: 1; Manu 17,4 + 72 − 72: 17.
    'without a rating' => [null, [
        new RankedNet(gross: 74, indexBeforeT: 10, playingHandicap: 1, net: 73, rank: 2),
        new RankedNet(gross: 88, indexBeforeT: 174, playingHandicap: 17, net: 71, rank: 1),
    ]],
]);

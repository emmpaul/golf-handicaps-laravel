<?php

namespace App\Domain\Handicaps;

/**
 * A player round for a net leaderboard: its gross, the index of the player just before the round
 * (null for a first round), the par total of the round and the confirmed rating of its course,
 * null without it.
 */
final readonly class NetEntry
{
    public function __construct(
        public int $gross,
        public ?int $indexBeforeT,
        public int $par,
        public ?CourseRating $rating,
    ) {}
}

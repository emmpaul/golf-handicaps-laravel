<?php

namespace App\Domain\Courses\Queries;

use App\Domain\CourseMatch;
use App\Models\Round;
use App\Models\RoundHole;
use App\Models\RoundPlayer;

/**
 * The rounds of a course and tees, matched by CourseMatch.
 */
final class CourseRounds
{
    public function exist(string $courseName, string $tees): bool
    {
        return Round::query()->tap(CourseMatch::on('rounds', $courseName, $tees))->exists();
    }

    /**
     * The par total of the most recent round of the course and tees, by date of play, then date
     * of saving and id, as Next; null when no round is left on them.
     */
    public function latestPar(string $courseName, string $tees): ?int
    {
        $latest = Round::query()
            ->tap(CourseMatch::on('rounds', $courseName, $tees))
            ->orderByDesc('rounds.played_on')
            ->orderByDesc('rounds.created_at')
            ->orderByDesc('rounds.id')
            ->value('rounds.id');

        return $latest === null ? null : (int) RoundHole::query()->where('round_id', $latest)->sum('par');
    }

    /**
     * The players who have at least one round on the course and tees.
     *
     * @return list<string>
     */
    public function playerIds(string $courseName, string $tees): array
    {
        /** @var list<string> */
        return array_values(RoundPlayer::query()
            ->join('rounds', 'rounds.id', '=', 'round_players.round_id')
            ->tap(CourseMatch::on('rounds', $courseName, $tees))
            ->distinct()
            ->orderBy('round_players.player_id')
            ->pluck('round_players.player_id')
            ->all());
    }
}

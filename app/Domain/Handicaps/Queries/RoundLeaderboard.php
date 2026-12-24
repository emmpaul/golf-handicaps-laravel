<?php

namespace App\Domain\Handicaps\Queries;

use App\Domain\Handicaps\CourseRating;
use App\Domain\Handicaps\NetEntry;
use App\Domain\Handicaps\NetRanking;
use App\Domain\Handicaps\RankedNet;
use App\Domain\Handicaps\RatedCourse;
use App\Models\Round;
use App\Models\RoundPlayer;

/**
 * The net leaderboard of a round (spec rounds, « Classement net d'un round », « Handicap de
 * jeu d'un round »), port of roundLeaderboard of the Next.js application: the lines in the
 * order of the card with their gross and the index just before the round from
 * player_round_stats, ranked on the rating of the round. Neither the playing handicap nor the
 * net is stored: they follow the rating, which can change. The confirmed rating of the round comes
 * with the lines, null without it.
 */
final class RoundLeaderboard
{
    public function __construct(private readonly ConfirmedRating $confirmedRating) {}

    /**
     * @return array{rating: array{ratingT: int, slope: int}|null, lines: list<array{playerId: string, name: string, colorSlot: int, gross: int, indexBeforeT: int|null, playingHandicap: int|null, net: int|null, rank: int|null}>}
     */
    public function for(Round $round): array
    {
        $rating = $this->confirmedRating->for($round->course_name, $round->tees);
        $par = $this->par($round);
        $applied = $rating ?? CourseRating::fallback($par);

        $lines = RoundPlayer::query()
            ->withPlayerStats()
            ->where('round_players.round_id', $round->id)
            ->orderBy('round_players.position')
            ->toBase()
            ->get(['round_players.player_id', 'players.name', 'player_slots.color_slot', 'player_round_stats.gross', 'player_round_stats.index_before_t'])
            ->all();

        $ranked = NetRanking::rank(
            array_values(array_map(fn (object $line): NetEntry => new NetEntry(
                (int) $line->gross,
                $line->index_before_t === null ? null : (int) $line->index_before_t,
            ), $lines)),
            new RatedCourse($applied->ratingT, $applied->slope, $par),
        );

        return [
            'rating' => $rating?->toArray(),
            'lines' => array_map(fn (object $line, RankedNet $net): array => [
                'playerId' => $line->player_id,
                'name' => $line->name,
                'colorSlot' => (int) $line->color_slot,
                'gross' => $net->gross,
                'indexBeforeT' => $net->indexBeforeT,
                'playingHandicap' => $net->playingHandicap,
                'net' => $net->net,
                'rank' => $net->rank,
            ], $lines, $ranked),
        ];
    }

    /**
     * The par total of the round's own holes; loaded once, shared with the caller.
     */
    private function par(Round $round): int
    {
        $round->loadMissing('holes');

        return (int) $round->holes->sum('par');
    }
}

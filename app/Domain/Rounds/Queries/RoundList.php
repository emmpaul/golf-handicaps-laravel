<?php

namespace App\Domain\Rounds\Queries;

use App\Domain\CourseMatch;
use App\Domain\Handicaps\CourseRating;
use App\Domain\Handicaps\NetEntry;
use App\Domain\Handicaps\NetRanking;
use App\Domain\RoundOrder;
use App\Models\PlayerRoundStat;
use App\Models\Round;
use App\Models\RoundPlayer;

/**
 * The rounds of the Rounds page (spec rounds, « Liste des rounds »): from the latest to the
 * oldest by date of play, then by date of saving, each with the gross of its players in the
 * order of the card and the colour slot of each player (design D6), and its net winners: every
 * player ranked first, ties included, none when nobody had an index before the round. Four
 * queries whatever the number of rounds.
 *
 * The gross comes from player_round_stats: every write of a round fills the statistics of its
 * players in its transaction (ADR 0010). A player without them is an error, never a default.
 */
final class RoundList
{
    /**
     * @return list<array{id: string, playedOn: string, courseName: string, tees: string, players: list<array{name: string, gross: int, colorSlot: int}>, netWinners: list<string>}>
     */
    public function get(): array
    {
        $rounds = Round::query()
            ->with(['lines.player' => fn ($query) => $query->select('players.id', 'players.name')->withColorSlot()])
            ->tap(RoundOrder::latestFirst(...))
            ->get();

        $stats = $this->statsByRound();

        return array_values($rounds->map(fn (Round $round): array => [
            'id' => $round->id,
            'playedOn' => $round->played_on->toDateString(),
            'courseName' => $round->course_name,
            'tees' => $round->tees,
            'players' => array_values($round->lines->map(fn (RoundPlayer $line): array => [
                'name' => $line->player->name,
                'gross' => $stats[$round->id][$line->player_id]->gross,
                'colorSlot' => $line->player->color_slot,
            ])->all()),
            'netWinners' => $this->netWinners($round, $stats),
        ])->all());
    }

    /**
     * The player rounds of player_round_stats, keyed by round then by player: the gross, the
     * index before the round, the par total of the round and the confirmed rating of its course
     * and tees, null without it. One query.
     *
     * @return array<string, array<string, NetEntry>>
     */
    private function statsByRound(): array
    {
        $rows = PlayerRoundStat::query()
            ->toBase()
            ->join('rounds', 'rounds.id', '=', 'player_round_stats.round_id')
            ->leftJoin('course_ratings', CourseMatch::ratingOfRound(...))
            ->select([
                'player_round_stats.round_id',
                'player_round_stats.player_id',
                'player_round_stats.gross',
                'player_round_stats.index_before_t',
                'course_ratings.rating_t',
                'course_ratings.slope',
            ])
            ->selectRaw('(select sum(round_holes.par) from round_holes where round_holes.round_id = rounds.id) as par')
            ->get();

        $byRound = [];
        foreach ($rows as $row) {
            $byRound[$row->round_id][$row->player_id] = new NetEntry(
                (int) $row->gross,
                $row->index_before_t === null ? null : (int) $row->index_before_t,
                (int) $row->par,
                CourseRating::confirmed(
                    $row->rating_t === null ? null : (int) $row->rating_t,
                    $row->slope === null ? null : (int) $row->slope,
                ),
            );
        }

        return $byRound;
    }

    /**
     * The names of the players ranked first in net, in the order of the card.
     *
     * @param  array<string, array<string, NetEntry>>  $stats  keyed by round then by player
     * @return list<string>
     */
    private function netWinners(Round $round, array $stats): array
    {
        $lines = array_values($round->lines->all());

        $ranked = NetRanking::rank(array_map(fn (RoundPlayer $line): NetEntry => $stats[$round->id][$line->player_id], $lines));

        $winners = [];
        foreach ($lines as $i => $line) {
            if ($ranked[$i]->rank === 1) {
                $winners[] = $line->player->name;
            }
        }

        return $winners;
    }
}

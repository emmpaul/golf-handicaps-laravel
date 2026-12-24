<?php

namespace App\Domain;

use Illuminate\Contracts\Database\Query\Builder;

/**
 * The order of the rounds (spec rounds, « Liste des rounds »; spec handicap-index): by date of
 * play, then by date of saving, then by id, so that two rounds never tie. Plugged where the query
 * sorts its rounds, ->tap(RoundOrder::latestFirst(...)): after the key of a distinct on, before
 * the sorts within a round.
 */
final class RoundOrder
{
    public static function latestFirst(Builder $query): void
    {
        $query->orderByDesc('rounds.played_on')->orderByDesc('rounds.created_at')->orderByDesc('rounds.id');
    }

    public static function oldestFirst(Builder $query): void
    {
        $query->orderBy('rounds.played_on')->orderBy('rounds.created_at')->orderBy('rounds.id');
    }
}

<?php

namespace App\Domain\Rounds\Queries;

use App\Domain\CourseMatch;
use App\Domain\RoundOrder;
use App\Models\Round;
use App\Models\RoundHole;

/**
 * The known courses (spec rounds, « Parcours connus »): one per course and tees, without case
 * nor surrounding spaces, with the pars, indexes and distances of the latest round played there,
 * by date of play then by date of saving.
 */
final class KnownCourses
{
    /**
     * @return list<array{courseName: string, tees: string, pars: list<int>, strokeIndexes: list<int>, distances: list<int|null>}>
     */
    public function get(): array
    {
        $key = CourseMatch::key('rounds');

        return array_values(Round::query()
            ->selectRaw("distinct on ({$key}) *")
            ->with('holes')
            ->orderByRaw($key)
            ->tap(RoundOrder::latestFirst(...))
            ->get()
            ->map(fn (Round $round): array => [
                'courseName' => $round->course_name,
                'tees' => $round->tees,
                'pars' => array_values($round->holes->map(fn (RoundHole $hole): int => $hole->par)->all()),
                'strokeIndexes' => array_values($round->holes->map(fn (RoundHole $hole): int => $hole->stroke_index)->all()),
                'distances' => array_values($round->holes->map(fn (RoundHole $hole): ?int => $hole->distance)->all()),
            ])
            ->all());
    }

    /**
     * The known course of this name and tees, written as its entry of the list, null when nobody
     * played there.
     *
     * @return array{courseName: string, tees: string}|null
     */
    public function find(string $courseName, string $tees): ?array
    {
        $round = Round::query()
            ->tap(CourseMatch::on('rounds', $courseName, $tees))
            ->tap(RoundOrder::latestFirst(...))
            ->first(['course_name', 'tees']);

        return $round === null ? null : ['courseName' => $round->course_name, 'tees' => $round->tees];
    }
}

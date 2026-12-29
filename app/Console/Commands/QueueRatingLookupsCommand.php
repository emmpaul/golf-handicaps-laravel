<?php

namespace App\Console\Commands;

use App\Domain\CourseMatch;
use App\Domain\Courses\Actions\QueueCourseRatingLookup;
use App\Domain\RoundOrder;
use App\Models\Round;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

/**
 * Run by the migrate service of the stack after the recompute of the history, at every
 * deployment: each course and tees of a round without a row of course_ratings gets its lookup
 * queued, once (design D6 of course-rating-sgt). The row keeps the text of the oldest round of the
 * pair. A second run queues nothing. Only the worker reaches Simulator Golf Tour.
 */
#[Signature('golf:queue-rating-lookups')]
#[Description('Queue the rating lookup of every course and tees without a rating row')]
class QueueRatingLookupsCommand extends Command
{
    public function handle(QueueCourseRatingLookup $queueCourseRatingLookup): int
    {
        $key = CourseMatch::key('rounds');

        $rounds = Round::query()
            ->selectRaw("distinct on ({$key}) course_name, tees")
            ->orderByRaw($key)
            ->tap(RoundOrder::oldestFirst(...))
            ->get();

        $count = DB::transaction(fn (): int => $rounds
            ->filter(fn (Round $round): bool => $queueCourseRatingLookup->handle($round->course_name, $round->tees))
            ->count());

        $this->info($count > 1
            ? "{$count} recherches de rating mises en file."
            : "{$count} recherche de rating mise en file.");

        return self::SUCCESS;
    }
}

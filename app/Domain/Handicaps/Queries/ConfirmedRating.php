<?php

namespace App\Domain\Handicaps\Queries;

use App\Domain\CourseMatch;
use App\Domain\Handicaps\CourseRating;
use App\Models\CourseRating as CourseRatingRow;

/**
 * The confirmed rating of a course and tees, null without it: a row of the lookup without
 * confirmed values counts as no rating (design D1 of course-rating-sgt). One query.
 */
final class ConfirmedRating
{
    public function for(string $courseName, string $tees): ?CourseRating
    {
        $row = CourseRatingRow::query()
            ->tap(CourseMatch::on('course_ratings', $courseName, $tees))
            ->first(['rating_t', 'slope']);

        return CourseRating::confirmed($row?->rating_t, $row?->slope);
    }
}

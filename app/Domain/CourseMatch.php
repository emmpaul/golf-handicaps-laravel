<?php

namespace App\Domain;

use Closure;
use Illuminate\Contracts\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;

/**
 * What « the same course » means (spec rounds, « Parcours connus »): the same course name and the
 * same tees, without case nor surrounding spaces. Always compared in SQL, never in PHP, whose
 * lower case is not the one of PostgreSQL (« İ »). The unique index of course_ratings holds the
 * same expression, written in its migration.
 */
final class CourseMatch
{
    /**
     * The course and tees of a row, for distinct on, order by, partition by and, on
     * course_ratings, on conflict (…), where PostgreSQL infers the unique index.
     *
     * @param  literal-string  $table  rounds or course_ratings
     * @return literal-string
     */
    public static function key(string $table): string
    {
        return "lower(trim({$table}.course_name)), lower(trim({$table}.tees))";
    }

    /**
     * Keeps the rows of $table on this course and tees: ->tap(CourseMatch::on('rounds', …)).
     *
     * @param  literal-string  $table  rounds or course_ratings
     * @return Closure(Builder): void
     */
    public static function on(string $table, string $courseName, string $tees): Closure
    {
        $key = self::key($table);

        return function (Builder $query) use ($key, $courseName, $tees): void {
            $query->whereRaw("({$key}) = (lower(trim(?)), lower(trim(?)))", [$courseName, $tees]);
        };
    }

    /**
     * Joins each round to the row of course_ratings of its course and tees:
     * ->leftJoin('course_ratings', CourseMatch::ratingOfRound(...)).
     *
     * The caller reads rating_t and slope, both null without a confirmed rating, and never filters
     * on status = 'confirmed': a relaunched lookup puts the row back to pending while its rating
     * still applies.
     */
    public static function ratingOfRound(JoinClause $join): void
    {
        $join->whereRaw('('.self::key('course_ratings').') = ('.self::key('rounds').')');
    }
}

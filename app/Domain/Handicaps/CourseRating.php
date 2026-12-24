<?php

namespace App\Domain\Handicaps;

/**
 * The course rating of a course and tees, in tenths (714 = 71,4), and its slope: the confirmed
 * one, or the fallback of a round without it.
 */
final readonly class CourseRating
{
    public function __construct(
        public int $ratingT,
        public int $slope,
    ) {}

    /**
     * The confirmed rating, from the two columns of course_ratings; null without it. Its CHECKs
     * set rating_t and slope together.
     */
    public static function confirmed(?int $ratingT, ?int $slope): ?self
    {
        return $ratingT === null || $slope === null ? null : new self($ratingT, $slope);
    }

    /**
     * Without a confirmed rating: the par total of the round × 10 and 113.
     */
    public static function fallback(int $par): self
    {
        return new self($par * 10, 113);
    }

    /**
     * @return array{ratingT: int, slope: int}
     */
    public function toArray(): array
    {
        return ['ratingT' => $this->ratingT, 'slope' => $this->slope];
    }
}

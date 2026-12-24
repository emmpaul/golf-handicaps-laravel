<?php

/*
 * Spec rounds « Rating affichée sur le round »; spec virtual-match « Net d'un joueur-round »;
 * design D3 of single-net-computation.
 *
 * Mutations that turn these tests red:
 * - the rating read without CourseMatch: the Red tees, with only the Blue ones rated, read 775 and
 *   155;
 * - the rating read in tees_read: the proposal not confirmed reads 714 and 144.
 */

use App\Domain\Handicaps\CourseRating as ConfirmedCourseRating;
use App\Domain\Handicaps\Queries\ConfirmedRating;
use App\Models\CourseRating;

test('only the confirmed rating of the course and tees is read', function (string $state, ?ConfirmedCourseRating $expected) {
    CourseRating::factory()->{$state}()->create();

    expect(app(ConfirmedRating::class)->for('BETHPAGE BLACK', 'Red'))->toEqual($expected);
})->with([
    'the Red tees rated 71,4 / 144' => ['bethpageRed', new ConfirmedCourseRating(714, 144)],
    'only the Blue tees rated' => ['bethpageBlue', null],
    'a proposal of 71,4 / 144 not confirmed' => ['proposed', null],
]);

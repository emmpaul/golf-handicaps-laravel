<?php

/*
 * Mutations that turn these tests red:
 * - ScoreFactory or AiUsageFactory deleted: Score or AiUsage has no factory;
 * - a model added to app/Models without its factory, or left out of the literal list;
 * - withPlayers() that gives a score of 16 or skips a hole: RoundCardChecks finds a problem;
 * - PlayerRoundStatFactory without the line of its player on its round: the composite foreign
 *   key of player_round_stats refuses the row;
 * - ImportFactory::ready() without the reference draft: the CHECK of imports refuses a ready
 *   import without draft, or the par total differs;
 * - CourseRatingFactory::manual() that sets the status Failed, or drops its note; manual() or
 *   failed() that sets a rating, a slope and a source, which the CHECKs of course_ratings accept.
 */

use App\Domain\Courses\CourseRatingStatus;
use App\Domain\Rounds\RoundCard;
use App\Domain\Rounds\RoundCardChecks;
use App\Models\CourseRating;
use App\Models\Import;
use App\Models\Player;
use App\Models\PlayerRoundStat;
use App\Models\Round;
use Database\Factories\CourseRatingFactory;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Model;

test('every model of app/Models has its factory', function () {
    $models = collect(glob(app_path('Models/*.php')) ?: [])
        ->map(fn (string $path): string => basename($path, '.php'))
        ->sort()->values()->all();

    expect($models)->toBe(['AiUsage', 'CourseRating', 'Import', 'Player', 'PlayerAlias', 'PlayerRoundStat', 'Round', 'RoundHole', 'RoundPlayer', 'Score']);

    foreach ($models as $model) {
        /** @var class-string<Model> $class */
        $class = "App\\Models\\{$model}";

        expect(class_exists(Factory::resolveFactoryName($class)))->toBeTrue("{$model} has no factory")
            ->and($class::factory()->make())->toBeInstanceOf($class);
    }
});

test('a round made with two players has a coherent card', function () {
    $gab = Player::factory()->create(['name' => 'Gab']);
    $manu = Player::factory()->create(['name' => 'Manu']);

    $round = Round::factory()->withPlayers($gab, $manu)->create();

    expect($round->holes()->count())->toBe(18)
        ->and($round->lines()->pluck('player_id')->all())->toBe([$gab->id, $manu->id])
        ->and($round->scores()->count())->toBe(36)
        ->and(RoundCardChecks::problems(RoundCard::fromRound($round)))->toBe([]);
});

test('the history factory needs no other preparation', function () {
    $stat = PlayerRoundStat::factory()->create();

    expect(PlayerRoundStat::query()->count())->toBe(1)
        ->and($stat->round->lines()->pluck('player_id')->all())->toBe([$stat->player_id]);
});

test('a ready import is made with the draft of the reference card', function () {
    $import = Import::factory()->ready()->create();

    expect($import->fresh()?->draft['par']['total'])->toBe(71);
});

test('a rating left to a manual entry or failed keeps its reason, without rating', function (Closure $state, array $expected) {
    /** @var CourseRatingFactory $factory */
    $factory = $state(CourseRating::factory());
    $rating = $factory->create()->fresh();

    expect([$rating?->status, $rating?->rating_t, $rating?->slope, $rating?->source, $rating?->note])->toBe($expected);
})->with([
    'manual' => [fn (CourseRatingFactory $factory) => $factory->manual('Lecture IA impossible'), [CourseRatingStatus::Manual, null, null, null, 'Lecture IA impossible']],
    'failed' => [fn (CourseRatingFactory $factory) => $factory->failed(), [CourseRatingStatus::Failed, null, null, null, 'SGT injoignable']],
]);

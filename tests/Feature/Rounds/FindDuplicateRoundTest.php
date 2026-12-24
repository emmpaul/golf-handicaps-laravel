<?php

/*
 * Mutations that turn these tests red:
 * - the filter of the course and tees removed: the same card on another course or other tees finds
 *   the reference round;
 * - the « player:gross » signature left unsorted: the lines in the other order find nothing;
 * - the except round not left out: the correction of the round finds the round itself;
 * - the gross left out of the signature: Manu at 87 finds the reference round.
 */

use App\Domain\Rounds\Actions\CreateRound;
use App\Domain\Rounds\Queries\FindDuplicateRound;
use App\Domain\Rounds\RoundCardShape;
use App\Models\Player;

beforeEach(function () {
    $this->gab = Player::factory()->create(['name' => 'Gab']);
    $this->manu = Player::factory()->create(['name' => 'Manu']);
    $this->reference = app(CreateRound::class)->handle(RoundCardShape::card(referenceCardData($this->gab->id, $this->manu->id)));
    // Same course and date, other players: never the duplicate.
    $sean = Player::factory()->create(['name' => 'Sean']);
    app(CreateRound::class)->handle(RoundCardShape::card(referenceCardData($this->gab->id, $sean->id)));
});

test('the same card finds the saved round', function () {
    $card = RoundCardShape::card(referenceCardData($this->gab->id, $this->manu->id));

    expect(app(FindDuplicateRound::class)->for($card)?->id)->toBe($this->reference->id);
});

test('the same card on another course or other tees finds nothing', function (string $courseName, string $tees) {
    $card = referenceCardData($this->gab->id, $this->manu->id);
    $card['courseName'] = $courseName;
    $card['tees'] = $tees;

    expect(app(FindDuplicateRound::class)->for(RoundCardShape::card($card)))->toBeNull();
})->with([
    'another course' => ['PAYNES VALLEY', 'Red'],
    'other tees' => ['BETHPAGE BLACK', 'Blue'],
]);

test('the lines in the other order find the saved round', function () {
    $card = referenceCardData($this->gab->id, $this->manu->id);
    $card['lines'] = array_reverse($card['lines']);

    expect(app(FindDuplicateRound::class)->for(RoundCardShape::card($card))?->id)->toBe($this->reference->id);
});

test('another gross finds nothing', function () {
    $card = referenceCardData($this->gab->id, $this->manu->id);
    $card['lines'][1]['strokes'][0] = 6;

    expect(app(FindDuplicateRound::class)->for(RoundCardShape::card($card)))->toBeNull();
});

test('the corrected round is not its own duplicate', function () {
    $card = RoundCardShape::card(referenceCardData($this->gab->id, $this->manu->id));

    expect(app(FindDuplicateRound::class)->for($card, $this->reference))->toBeNull();
});

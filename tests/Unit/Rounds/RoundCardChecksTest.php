<?php

/*
 * tests/fixtures/round-checks.json is shared with resources/js/lib/round-checks.test.ts: a gap
 * between the PHP and TypeScript checks turns one of the two red.
 *
 * Mutations that turn these tests red:
 * - the score bound at 14: « Score 16 hors de 1 à 14 » instead of « … 1 à 15 », and the score
 *   of 15 of the « score 15 » case is refused;
 * - the duplicate index not detected: the « index 1 en double » case finds no problem;
 * - the distance not checked: the « distance 1000 » case finds no problem;
 * - problemSummary() without the grouping: 18 empty cells say « Case vide » 18 times;
 * - problemSummary() that counts a message found once: « Par 6 hors de 3 à 5 (×1) »;
 * - the back sum compared over holes 10 to 17: « Somme retour 31 ≠ IN 35 » instead of « 34 », and
 *   the cards whose totals are right get a back sum problem;
 * - an empty read total ignored: the « total lu vide » case finds no problem;
 * - RoundCardShape::card() that loses the totals of the par: the « par OUT 37 » case finds no
 *   problem.
 */

use App\Domain\Rounds\Problem;
use App\Domain\Rounds\RoundCardChecks;
use App\Domain\Rounds\RoundCardShape;

/**
 * @return array<string, array{array<string, mixed>, list<array{message: string, cells: list<string>}>}>
 */
function roundCheckCases(): array
{
    $fixture = json_decode((string) file_get_contents(__DIR__.'/../../fixtures/round-checks.json'), true, flags: JSON_THROW_ON_ERROR);

    $cases = [];
    foreach ($fixture['cases'] as $case) {
        $cases[$case['name']] = [$case['card'], $case['problems']];
    }

    return $cases;
}

test('the shared table has its cases', function () {
    expect(array_keys(roundCheckCases()))->toBe([
        'carte de référence',
        'distances toutes vides',
        'index 1 en double',
        'par 6',
        'score 16',
        'score 15',
        'distance 1000',
        'case vide',
        'ligne sans joueur',
        'joueur en double',
        '0 ligne',
        '5 lignes',
        'parcours vide',
        'tees absents',
        'date vide',
        'somme aller fausse',
        'OUT + IN faux',
        'somme retour fausse',
        'total lu vide',
        'par OUT 37',
        'carte sans totaux lus',
    ]);
});

test('a card gets the problems of the shared table', function (array $card, array $problems) {
    $found = array_map(
        fn (Problem $problem): array => ['message' => $problem->message, 'cells' => $problem->cells],
        RoundCardChecks::problems(RoundCardShape::card($card)),
    );

    expect($found)->toBe($problems);
})->with(roundCheckCases());

// The same texts as the bar of the editor: resources/js/components/round-editor/editor-save-bar.test.tsx.
test('the summary joins the messages, the identical ones counted at the place of the first', function (array $messages, string $summary) {
    $problems = array_map(fn (string $message): Problem => new Problem($message, []), $messages);

    expect(RoundCardChecks::problemSummary($problems))->toBe($summary);
})->with([
    'one problem' => [['Par 6 hors de 3 à 5'], 'Par 6 hors de 3 à 5'],
    'two different problems' => [
        ['Somme aller 36 ≠ OUT 38', 'OUT + IN 72 ≠ TOT 70'],
        'Somme aller 36 ≠ OUT 38 · OUT + IN 72 ≠ TOT 70',
    ],
    '18 empty cells then a score' => [
        [...array_fill(0, 18, 'Case vide'), 'Score 16 hors de 1 à 15'],
        'Case vide (×18) · Score 16 hors de 1 à 15',
    ],
    'a line without player then two empty cells' => [
        ['Ligne sans joueur', 'Case vide', 'Case vide'],
        'Ligne sans joueur · Case vide (×2)',
    ],
    'two identical problems around another' => [
        ['Case vide', 'Par 6 hors de 3 à 5', 'Case vide'],
        'Case vide (×2) · Par 6 hors de 3 à 5',
    ],
]);

<?php

/*
 * Mutation that turns this test red: App\Support\Passcode::hmac() returns $value: the session then
 * keeps the passcode in clear.
 */

use App\Support\Passcode;
use Tests\TestCase;

// Passcode lit config('app.passcode') et config('app.key') : l'application doit être démarrée.
pest()->extend(TestCase::class);

beforeEach(function () {
    config(['app.passcode' => 'birdie-2026']);
});

test('the fingerprint does not contain the passcode', function () {
    expect(Passcode::fingerprint())->not->toContain('birdie-2026');
});

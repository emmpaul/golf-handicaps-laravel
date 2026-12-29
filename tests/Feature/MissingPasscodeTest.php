<?php

/*
 * Mutations that turn these tests red:
 * - remove EnsurePasscodeConfigured from the global middleware: /up answers 200, and /login
 *   reports no exception naming APP_PASSCODE;
 * - move the check into AppServiceProvider::boot() instead of the HTTP stack: config:cache
 *   boots the application without APP_PASSCODE and fails;
 * - in bootstrap/app.php, append AddSecurityHeaders to the global middleware instead of
 *   prepending it after EnsurePasscodeConfigured: the 500 is built outside it and carries
 *   none of the four security headers.
 */

use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Exceptions;

test('without a passcode an HTTP request fails with an error naming APP_PASSCODE', function (string $uri) {
    Exceptions::fake();
    config(['app.passcode' => '']);

    assertSecurityHeaders($this->get($uri)->assertInternalServerError());

    Exceptions::assertReported(fn (RuntimeException $exception): bool => $exception->getMessage()
        === 'APP_PASSCODE must be set: the shared passcode protects every page.');
})->with([
    'health' => ['/up'],
    'login page' => ['/login'],
]);

test('artisan commands run without a passcode', function () {
    // config:cache boots a fresh application that reads the environment, not the test config.
    // APP_CONFIG_CACHE keeps the cached configuration away from bootstrap/cache, shared with the
    // running app.
    $cachePath = sys_get_temp_dir().'/missing-passcode-config-'.getmypid().'.php';

    try {
        [$exitCode, $cachedPasscode] = underEnvironment(
            ['APP_PASSCODE' => '', 'APP_CONFIG_CACHE' => $cachePath],
            function () use ($cachePath): array {
                $exitCode = Artisan::call('config:cache');
                $cachedPasscode = (require $cachePath)['app']['passcode'];
                Artisan::call('config:clear');

                return [$exitCode, $cachedPasscode];
            },
        );
    } finally {
        @unlink($cachePath);
    }

    expect($exitCode)->toBe(0)
        ->and($cachedPasscode)->toBe('');
});

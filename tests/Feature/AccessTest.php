<?php

/*
 * Mutations that turn these tests red:
 * - remove RequirePasscode from the web group in bootstrap/app.php: / and the section page
 *   answer 200 and /icon-admin answers 404 without a session;
 * - in RequirePasscode, replace the fingerprint comparison with
 *   $request->session()->has('access.passcode'): the session opened with birdie-2026 still
 *   gets in after the passcode becomes eagle-2027;
 * - in bootstrap/app.php, place RequirePasscode after PreventRequestForgery in the priority
 *   list: the stale CSRF token then answers 419 instead of 401;
 * - in RequirePasscode, answer an Inertia write with redirect('/login', 307): the PUT visit gets
 *   307, which the Inertia client replays as a PUT on /login (405), instead of 303;
 * - the placeholder route put back for /strokes (Route::inertia('/strokes/{path?}', …) with
 *   ->where('path', '.*')): /strokes/xyz answers 200 instead of 404.
 */

use App\Support\Passcode;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Facades\Route;
use Inertia\Testing\AssertableInertia as Assert;

// « Sans session » of home-dashboard (« Accueil protégé », /), handicap-index (« Un joueur à la
// fois sur la page Handicaps », /handicaps) and match-strokes (« Page Coups protégée et sans
// écriture », /strokes): the redirection of each address. The answer without the data of the
// group is proved for every address at once, since RequirePasscode builds one redirection, by
// IndexComputationPageTest (names, score) and RoundComparePageTest (names, course).
test('a page without a session redirects to the login page', function (string $uri) {
    $this->get($uri)->assertRedirect('/login');
})->with([
    'home' => ['/'],
    'section' => ['/rounds/0190a6b2-7c3e-7000-8000-000000000001'],
    'handicaps' => ['/handicaps'],
    'strokes' => ['/strokes'],
    'players' => ['/players'],
    'unknown address' => ['/icon-admin'],
]);

// Spec app-shell, « Page Coups toujours servie » and « Section qui a sa page »: the other tests of
// both pages create players first; an installation without INITIAL_PLAYERS has none.
// Mutations that turn these rows red:
// - StrokesController reads $standings->get()[0]['id']: /strokes answers 500;
// - CourseController::index() calls Player::query()->firstOrFail() when no course is known:
//   /courses answers 404.
test('the Coups and Parcours pages are served, even without any player', function (string $uri, string $component) {
    $this->withPasscodeSession()
        ->get($uri)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component($component));
})->with([
    'strokes' => ['/strokes', 'strokes/index'],
    'courses' => ['/courses', 'courses/index'],
]);

// « Sous-adresse inconnue » of handicap-index (« Un joueur à la fois sur la page Handicaps ») and
// match-strokes (« Page Coups protégée et sans écriture »).
test('a sub-address of a section without its own page answers 404', function (string $uri) {
    $this->withPasscodeSession()->get($uri)->assertNotFound();
})->with([
    'handicaps' => ['/handicaps/0190a6b2-7c3e-7000-8000-000000000001'],
    'strokes' => ['/strokes/xyz'],
]);

test('an unknown address with a session answers 404', function () {
    $this->withPasscodeSession()->get('/icon-admin')->assertNotFound();
});

test('the open routes answer without a session', function (string $uri) {
    $this->get($uri)->assertOk();
})->with([
    'version' => ['/api/version'],
    'health' => ['/up'],
]);

test('an address close to the version route answers 404', function (string $uri) {
    $this->get($uri)->assertNotFound();
})->with([
    'sub-address' => ['/api/version/x'],
    'plural' => ['/api/versions'],
]);

test('a session opened with a former passcode is redirected to the login page', function () {
    $this->withSession([Passcode::SESSION_KEY => Passcode::fingerprint()]);

    config(['app.passcode' => 'eagle-2027']);

    $this->get('/')->assertRedirect('/login');
});

describe('a write without a session', function () {
    beforeEach(function () {
        $this->writes = 0;

        $write = function () {
            $this->writes++;

            return response()->noContent();
        };

        Route::middleware('web')->post('/test-write', $write);
        Route::middleware('web')->put('/test-write', $write);
    });

    test('a JSON client gets 401 and nothing is written', function () {
        $this->postJson('/test-write')
            ->assertUnauthorized()
            ->assertExactJson(['error' => 'Session requise']);

        expect($this->writes)->toBe(0);
    });

    test('an Inertia visit is redirected to the login page and nothing is written', function () {
        $this->withHeader('X-Inertia', 'true')
            ->post('/test-write')
            ->assertRedirect('/login');

        expect($this->writes)->toBe(0);
    });

    test('an Inertia PUT visit gets a 303 to the login page and nothing is written', function () {
        // HandleInertiaRequests runs inside RequirePasscode and never sees this redirect: the global
        // Inertia\Middleware\EnsureGetOnRedirect turns the 302 into the 303 the client follows
        // with a GET.
        $this->withHeader('X-Inertia', 'true')
            ->put('/test-write')
            ->assertStatus(303)
            ->assertHeader('Location', url('/login'));

        expect($this->writes)->toBe(0);
    });

    test('a stale CSRF token gets 401, not 419', function () {
        // PreventRequestForgery skips its check while unit tests run: this subclass keeps it on.
        $this->app->bind(PreventRequestForgery::class, fn ($app) => new class($app, $app['encrypter']) extends PreventRequestForgery
        {
            protected function runningUnitTests(): bool
            {
                return false;
            }
        });

        $this->withHeader('X-CSRF-TOKEN', 'token-of-the-former-session')
            ->postJson('/test-write')
            ->assertUnauthorized()
            ->assertExactJson(['error' => 'Session requise']);

        expect($this->writes)->toBe(0);
    });
});

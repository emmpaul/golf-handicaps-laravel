<?php

/*
 * Spec browser-verification, « Carte des fonctionnalités ».
 * Mutation that turns this test red: remove `/strokes` from features/handicaps.md of the
 * skill verify-golf-handicaps, or add a page such as /rounds/compare without adding it to the map.
 */

use Illuminate\Routing\Route;
use Illuminate\Routing\Router;

test('every page of the application is in the feature map of verify-golf-handicaps', function () {
    $cited = [];

    foreach (glob(base_path('.ai/skills/verify-golf-handicaps/features/*.md')) ?: [] as $file) {
        // Its table cites every page: only the file that says how to drive a page counts.
        if (basename($file) === 'README.md') {
            continue;
        }

        preg_match_all('#`(/[^`?\s]*)[^`]*`#', (string) file_get_contents($file), $matches);
        $cited = [...$cited, ...$matches[1]];
    }

    $pages = collect(app(Router::class)->getRoutes()->getRoutes())
        ->filter(fn (Route $route): bool => in_array('GET', $route->methods(), true))
        ->reject(fn (Route $route): bool => $route->isFallback
            || str_starts_with($route->uri(), 'api/')
            || str_ends_with($route->uri(), '/photo')
            // Framework routes: health check and local disk.
            || in_array($route->uri(), ['up', 'storage/{path}'], true))
        ->map(fn (Route $route): string => '/'.ltrim($route->uri(), '/'))
        ->sort()
        ->values()
        ->all();

    expect($pages)->toContain('/', '/login', '/rounds/{round}')
        ->and(array_values(array_diff($pages, $cited)))->toBe([]);
});

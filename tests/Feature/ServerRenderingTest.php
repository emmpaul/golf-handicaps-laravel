<?php

use Illuminate\Support\Facades\Vite;

/*
 * Spec local-development-environment (remove-unused-config), « Pages sans rendu côté serveur »;
 * design D1.
 *
 * Mutation that turns this test red: 'enabled' of ssr set back to true in config/inertia.php.
 * The page then asks the development server for its render, a stray request, and answers 500.
 */

test('a page opened while the development server runs asks it for no render', function () {
    // Never public/hot, which may belong to a running `make dev`.
    $hotFile = (string) tempnam(sys_get_temp_dir(), 'vite-hot-');

    try {
        file_put_contents($hotFile, 'http://localhost:5173');
        Vite::useHotFile($hotFile);

        $this->get('/login')->assertOk();
    } finally {
        unlink($hotFile);
    }
});

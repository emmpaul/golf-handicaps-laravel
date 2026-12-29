<?php

namespace App\Http\Middleware;

use App\Domain\Imports\Queries\PendingImports;
use App\Support\AppBuild;
use App\Support\Passcode;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        return [
            ...parent::share($request),
            'app' => [
                'version' => AppBuild::version(),
                'commit' => AppBuild::commit(),
            ],
            // The badge of the Importer button (design D7, DO35): read with the page, one count, so
            // the badge and the home page do not shift when it arrives; only behind the passcode,
            // so /login tells nothing about the imports.
            ...Passcode::opened($request) ? [
                'pendingImports' => fn (): int => app(PendingImports::class)->count(),
            ] : [],
        ];
    }
}

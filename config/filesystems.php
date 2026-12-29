<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Filesystem Disks
    |--------------------------------------------------------------------------
    |
    | The application writes on the storage volume only. Laravel merges the
    | disks of its own defaults into this list.
    |
    */

    'disks' => [

        // Photos of the scorecards, under the storage volume but outside the root of local:
        // never served by storage/{path}, only by rounds.photo behind the session (design D7).
        'photos' => [
            'driver' => 'local',
            'root' => storage_path('app/photos'),
            'serve' => false,
            'throw' => false,
            'report' => false,
        ],

    ],

];

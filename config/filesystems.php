<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default Filesystem Disk
    |--------------------------------------------------------------------------
    |
    | Here you may specify the default filesystem disk that should be used
    | by the framework. The "local" disk, as well as a variety of cloud
    | based disks are available to your application for file storage.
    |
    */

    'default' => env('FILESYSTEM_DISK', 'local'),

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

        'local' => [
            'driver' => 'local',
            'root' => storage_path('app/private'),
            'serve' => true,
            'throw' => false,
            'report' => false,
        ],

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

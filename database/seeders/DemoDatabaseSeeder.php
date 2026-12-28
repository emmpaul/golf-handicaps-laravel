<?php

namespace Database\Seeders;

use App\Models\Import;
use App\Models\Player;
use App\Models\Round;

/**
 * The demonstration base of make demo: the development players, the reference round IMG_3064
 * with its photo, the generated rounds, the lookups of their three courses, the rating of
 * BETHPAGE BLACK / Red and three imports.
 * Written on a base without player, round nor import only, so that it never mixes with rounds
 * typed by hand.
 */
class DemoDatabaseSeeder extends DemoSeeder
{
    public function run(): void
    {
        $this->refuseBaseWhen(Player::query()->exists() || Round::query()->exists() || Import::query()->exists());

        $this->call([
            DevelopmentPlayersSeeder::class,
            DemoCourseRatingsSeeder::class,
            DemoRoundsSeeder::class,
            DemoConfirmedRatingSeeder::class,
            DemoImportsSeeder::class,
        ]);
    }
}

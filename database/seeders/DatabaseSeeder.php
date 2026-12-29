<?php

namespace Database\Seeders;

class DatabaseSeeder extends DemoSeeder
{
    /**
     * The minimal development base of make fresh: the players, no round.
     */
    public function run(): void
    {
        $this->call(DevelopmentPlayersSeeder::class);
    }
}

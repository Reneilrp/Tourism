<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            ZamboangaPoiSeeder::class,
            ZambasultaRegionalSeeder::class,
            InterfaithWorshipSeeder::class,
            PackageAndGuideSeeder::class,
        ]);
    }
}

<?php

namespace Database\Seeders;

use App\Models\Community;
use Illuminate\Database\Seeder;

class CommunitySeeder extends Seeder
{
    public function run(): void
    {
        $communities = [
            ['name' => 'Manase', 'city' => 'Blantyre', 'country' => 'Malawi'],
            ['name' => 'Nancholi', 'city' => 'Blantyre', 'country' => 'Malawi'],
        ];

        foreach ($communities as $community) {
            Community::firstOrCreate(['name' => $community['name']], $community);
        }
    }
}

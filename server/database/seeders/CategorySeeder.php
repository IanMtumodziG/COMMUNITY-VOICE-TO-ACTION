<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            ['name' => 'Water supply interruption', 'description' => 'No water or very low pressure in the area'],
            ['name' => 'Burst pipe', 'description' => 'A pipe has burst and water is leaking or flooding'],
            ['name' => 'Water leakage', 'description' => 'Slow or steady leak from infrastructure'],
            ['name' => 'Damaged water infrastructure', 'description' => 'Broken tap, valve, meter or other fitting'],
            ['name' => 'Water point or kiosk problem', 'description' => 'Communal water point not functioning'],
            ['name' => 'Maintenance issue', 'description' => 'Scheduled or unscheduled maintenance needed'],
            ['name' => 'Other water-service concern', 'description' => 'Water-related issue not covered above'],
        ];

        foreach ($categories as $category) {
            Category::firstOrCreate(['name' => $category['name']], $category);
        }
    }
}

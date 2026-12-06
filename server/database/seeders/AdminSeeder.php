<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => 'admin@cva.test'],
            [
                'name' => 'CVA Admin',
                'email' => 'admin@cva.test',
                'password' => 'password123',
                'role' => User::ROLE_ADMIN,
                'community_id' => null,
            ]
        );
    }
}

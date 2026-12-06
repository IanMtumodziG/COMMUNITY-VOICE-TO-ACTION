<?php

namespace Database\Seeders;

use App\Models\Community;
use App\Models\Incident;
use App\Models\IncidentReport;
use App\Models\Report;
use App\Models\User;
use Illuminate\Database\Seeder;

class StagingDemoSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            CommunitySeeder::class,
            CategorySeeder::class,
            AdminSeeder::class,
        ]);

        $manase = Community::where('name', 'Manase')->first();
        $nancholi = Community::where('name', 'Nancholi')->first();

        // Fictional users — one per role per community
        $moderator = User::firstOrCreate(
            ['email' => 'moderator@cva.test'],
            ['name' => 'Test Moderator', 'password' => 'password123', 'role' => 'moderator', 'community_id' => null]
        );

        $staffManase = User::firstOrCreate(
            ['email' => 'staff.manase@cva.test'],
            ['name' => 'Test Staff Manase', 'password' => 'password123', 'role' => 'institutional_staff', 'community_id' => $manase->id]
        );

        $staffNancholi = User::firstOrCreate(
            ['email' => 'staff.nancholi@cva.test'],
            ['name' => 'Test Staff Nancholi', 'password' => 'password123', 'role' => 'institutional_staff', 'community_id' => $nancholi->id]
        );

        $residentA = User::firstOrCreate(
            ['email' => 'resident.a@cva.test'],
            ['name' => 'Fictional Resident A', 'password' => 'password123', 'role' => 'resident', 'community_id' => $manase->id]
        );

        $residentB = User::firstOrCreate(
            ['email' => 'resident.b@cva.test'],
            ['name' => 'Fictional Resident B', 'password' => 'password123', 'role' => 'resident', 'community_id' => $manase->id]
        );

        $residentC = User::firstOrCreate(
            ['email' => 'resident.c@cva.test'],
            ['name' => 'Fictional Resident C', 'password' => 'password123', 'role' => 'resident', 'community_id' => $nancholi->id]
        );

        // Fictional reports
        $categories = \App\Models\Category::pluck('id', 'name');

        $reportA = Report::firstOrCreate(
            ['reference_number' => 'CVA-2026-00001'],
            [
                'user_id' => $residentA->id,
                'category_id' => $categories['Water point or kiosk problem'],
                'community_id' => $manase->id,
                'description' => 'The communal water tap near Manase market has not been working for three days. Many households depend on this tap.',
                'landmark' => 'Near Manase main market, opposite the school',
                'status' => 'submitted',
                'review_status' => 'linked',
            ]
        );

        $reportB = Report::firstOrCreate(
            ['reference_number' => 'CVA-2026-00002'],
            [
                'user_id' => $residentB->id,
                'category_id' => $categories['Water point or kiosk problem'],
                'community_id' => $manase->id,
                'description' => 'The water kiosk by the market is broken. No water since Monday.',
                'landmark' => 'Manase market kiosk',
                'status' => 'submitted',
                'review_status' => 'linked',
            ]
        );

        $reportC = Report::firstOrCreate(
            ['reference_number' => 'CVA-2026-00003'],
            [
                'user_id' => $residentC->id,
                'category_id' => $categories['Water leakage'],
                'community_id' => $nancholi->id,
                'description' => 'There is a slow leak from the pipe running along the main road in Nancholi. Water is pooling on the roadside.',
                'landmark' => 'Nancholi main road, near the junction',
                'status' => 'submitted',
                'review_status' => 'pending',
            ]
        );

        // Fictional incident linking reports A and B
        $incident = Incident::firstOrCreate(
            ['reference' => 'INC-2026-00001'],
            [
                'title' => 'Manase market water kiosk not functioning',
                'category_id' => $categories['Water point or kiosk problem'],
                'community_id' => $manase->id,
                'location_description' => 'Near Manase main market',
                'summary' => 'Multiple residents report the communal water tap near Manase market is not functioning.',
                'status' => 'open',
                'response_status' => 'awaiting_acknowledgement',
                'created_by' => $moderator->id,
            ]
        );

        IncidentReport::firstOrCreate(
            ['incident_id' => $incident->id, 'report_id' => $reportA->id],
            ['linked_by' => $moderator->id, 'link_reason' => 'Same water kiosk issue', 'active' => true]
        );

        IncidentReport::firstOrCreate(
            ['incident_id' => $incident->id, 'report_id' => $reportB->id],
            ['linked_by' => $moderator->id, 'link_reason' => 'Same water kiosk issue', 'active' => true]
        );

        $this->command->info('Staging demo data seeded with fictional users and reports.');
        $this->command->info('');
        $this->command->info('Test accounts (all passwords: password123):');
        $this->command->info('  admin@cva.test          — Administrator');
        $this->command->info('  moderator@cva.test      — Moderator');
        $this->command->info('  staff.manase@cva.test   — Institutional Staff (Manase)');
        $this->command->info('  staff.nancholi@cva.test — Institutional Staff (Nancholi)');
        $this->command->info('  resident.a@cva.test     — Resident A (Manase)');
        $this->command->info('  resident.b@cva.test     — Resident B (Manase)');
        $this->command->info('  resident.c@cva.test     — Resident C (Nancholi)');
    }
}

<?php

namespace App\Console\Commands;

use App\Models\AuditLog;
use App\Models\Notification;
use App\Models\NotificationDelivery;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class PurgeOldRecords extends Command
{
    protected $signature = 'cva:purge-old-records {--dry-run : Show what would be deleted without deleting}';
    protected $description = 'Remove old records according to the data-retention policy (config/retention.php)';

    public function handle(): int
    {
        $dryRun = $this->option('dry-run');
        $totals = [];

        $auditDays = config('retention.audit_logs', 365);
        if ($auditDays > 0) {
            $cutoff = now()->subDays($auditDays);
            $count = AuditLog::where('created_at', '<', $cutoff)->count();
            if (!$dryRun) {
                AuditLog::where('created_at', '<', $cutoff)->delete();
            }
            $totals['audit_logs'] = $count;
        }

        $readNotifDays = config('retention.read_notifications', 90);
        if ($readNotifDays > 0) {
            $cutoff = now()->subDays($readNotifDays);
            $count = Notification::where('is_read', true)
                ->where('read_at', '<', $cutoff)
                ->count();
            if (!$dryRun) {
                Notification::where('is_read', true)
                    ->where('read_at', '<', $cutoff)
                    ->delete();
            }
            $totals['read_notifications'] = $count;
        }

        $notifDays = config('retention.notifications', 180);
        if ($notifDays > 0) {
            $cutoff = now()->subDays($notifDays);
            $count = Notification::where('created_at', '<', $cutoff)->count();
            if (!$dryRun) {
                Notification::where('created_at', '<', $cutoff)->delete();
            }
            $totals['old_notifications'] = $count;
        }

        $deliveryDays = config('retention.notification_deliveries', 90);
        if ($deliveryDays > 0) {
            $cutoff = now()->subDays($deliveryDays);
            $count = NotificationDelivery::where('created_at', '<', $cutoff)->count();
            if (!$dryRun) {
                NotificationDelivery::where('created_at', '<', $cutoff)->delete();
            }
            $totals['notification_deliveries'] = $count;
        }

        $failedDays = config('retention.failed_jobs', 30);
        if ($failedDays > 0) {
            $cutoff = now()->subDays($failedDays);
            $count = DB::table('failed_jobs')->where('failed_at', '<', $cutoff)->count();
            if (!$dryRun) {
                DB::table('failed_jobs')->where('failed_at', '<', $cutoff)->delete();
            }
            $totals['failed_jobs'] = $count;
        }

        $prefix = $dryRun ? '[DRY RUN] Would delete' : 'Deleted';
        foreach ($totals as $type => $count) {
            $this->info("{$prefix}: {$count} {$type}");
        }

        $total = array_sum($totals);
        $this->info("{$prefix} {$total} records total.");

        return self::SUCCESS;
    }
}

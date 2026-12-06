<?php

return [
    // Number of days to keep records before soft-cleanup.
    // Set to 0 to disable cleanup for a given type.

    'audit_logs' => (int) env('RETENTION_AUDIT_LOGS', 365),
    'notifications' => (int) env('RETENTION_NOTIFICATIONS', 180),
    'notification_deliveries' => (int) env('RETENTION_DELIVERIES', 90),
    'failed_jobs' => (int) env('RETENTION_FAILED_JOBS', 30),
    'read_notifications' => (int) env('RETENTION_READ_NOTIFICATIONS', 90),
];

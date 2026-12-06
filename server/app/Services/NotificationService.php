<?php

namespace App\Services;

use App\Jobs\SendExternalNotification;
use App\Models\Incident;
use App\Models\IncidentReport;
use App\Models\Notification;
use App\Models\Report;

class NotificationService
{
    private const TEMPLATES = [
        'incident.acknowledged' => [
            'title' => 'Your report has been acknowledged',
            'message' => 'Your reported water-service problem has been received and acknowledged. You can follow further updates through your account.',
        ],
        'incident.assigned' => [
            'title' => 'Your reported issue has been assigned for attention',
            'message' => 'Your reported water-service issue has been assigned to an officer for review. You will receive updates as work progresses.',
        ],
        'incident.investigation_started' => [
            'title' => 'Your reported issue is being investigated',
            'message' => 'An investigation has started on the water-service problem you reported. Open your report to see the latest information.',
        ],
        'incident.investigation_completed' => [
            'title' => 'An investigation update is available',
            'message' => 'The investigation into the water-service problem you reported has been completed. Open your report for details.',
        ],
        'incident.work_planned' => [
            'title' => 'Work has been planned to address the issue',
            'message' => 'Corrective work has been planned to address the water-service issue you reported. Open your report for details.',
        ],
        'incident.progress_updated' => [
            'title' => 'There is a progress update',
            'message' => 'The institution has provided a new update about the work being undertaken to address the reported issue.',
        ],
        'incident.resolved' => [
            'title' => 'An institutional resolution has been recorded',
            'message' => 'The institution has recorded a resolution for the reported issue. Please open your report to review the update.',
        ],
        'feedback.submitted' => [
            'title' => 'Your feedback has been recorded',
            'message' => 'Thank you for your feedback on the resolution. Your response has been saved and will be reviewed.',
        ],
        'feedback.review_acknowledged' => [
            'title' => 'Your feedback has been reviewed',
            'message' => 'A moderator has reviewed your feedback on the resolution. Open your report for details.',
        ],
        'feedback.clarification_requested' => [
            'title' => 'Clarification requested on your feedback',
            'message' => 'A moderator has requested more information about the feedback you submitted. Please open your report to respond.',
        ],
        'feedback.referred' => [
            'title' => 'Your feedback has been referred for follow-up',
            'message' => 'Your feedback on the resolution has been referred for further institutional follow-up.',
        ],
        'incident.escalated' => [
            'title' => 'Your reported issue has been escalated',
            'message' => 'The response deadline for the water-service issue you reported has passed. The incident has been flagged for urgent attention.',
        ],
    ];

    public function notifyForIncident(int $incidentId, string $eventType, ?string $customMessage = null): int
    {
        $template = self::TEMPLATES[$eventType] ?? null;
        if (!$template) {
            return 0;
        }

        $linkedReports = IncidentReport::where('incident_id', $incidentId)
            ->where('active', true)
            ->get();

        if ($linkedReports->isEmpty()) {
            return 0;
        }

        $reportIds = $linkedReports->pluck('report_id')->unique();
        $reports = Report::whereIn('id', $reportIds)->get()->keyBy('id');

        $count = 0;

        foreach ($linkedReports as $link) {
            $report = $reports->get($link->report_id);
            if (!$report) continue;

            $eventKey = "{$eventType}:{$incidentId}:{$report->id}";

            $existing = Notification::where('event_key', $eventKey)
                ->where('user_id', $report->user_id)
                ->first();

            if ($existing) continue;

            $messageText = $customMessage ?? $template['message'];

            $notification = Notification::create([
                'user_id' => $report->user_id,
                'report_id' => $report->id,
                'incident_id' => $incidentId,
                'event_key' => $eventKey,
                'type' => $eventType,
                'title' => $template['title'],
                'message' => $messageText,
            ]);

            SendExternalNotification::dispatch(
                $report->user_id,
                $template['title'],
                $messageText,
                $notification->id,
            );

            $count++;
        }

        return $count;
    }

    public function notifyUser(int $userId, int $reportId, ?int $incidentId, string $eventType, ?string $customMessage = null): bool
    {
        $template = self::TEMPLATES[$eventType] ?? null;
        if (!$template) {
            return false;
        }

        $eventKey = "{$eventType}:{$incidentId}:{$reportId}";

        $existing = Notification::where('event_key', $eventKey)
            ->where('user_id', $userId)
            ->first();

        if ($existing) {
            return false;
        }

        $messageText = $customMessage ?? $template['message'];

        $notification = Notification::create([
            'user_id' => $userId,
            'report_id' => $reportId,
            'incident_id' => $incidentId,
            'event_key' => $eventKey,
            'type' => $eventType,
            'title' => $template['title'],
            'message' => $messageText,
        ]);

        SendExternalNotification::dispatch(
            $userId,
            $template['title'],
            $messageText,
            $notification->id,
        );

        return true;
    }

}

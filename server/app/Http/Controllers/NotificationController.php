<?php

namespace App\Http\Controllers;

use App\Models\Notification;
use App\Models\IncidentProgressUpdate;
use App\Models\IncidentResolution;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = Notification::where('user_id', $request->user()->id);

        if ($request->filled('filter')) {
            if ($request->filter === 'unread') {
                $query->where('is_read', false);
            } elseif ($request->filter === 'read') {
                $query->where('is_read', true);
            }
        }

        $notifications = $query->orderByDesc('created_at')->paginate(20);

        return response()->json($notifications);
    }

    public function unreadCount(Request $request): JsonResponse
    {
        $count = Notification::where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->count();

        return response()->json(['unread_count' => $count]);
    }

    public function markRead(Request $request, int $id): JsonResponse
    {
        $notification = Notification::where('user_id', $request->user()->id)->find($id);

        if (!$notification) {
            return response()->json(['message' => 'Notification not found.'], 404);
        }

        $notification->update([
            'is_read' => true,
            'read_at' => now(),
        ]);

        return response()->json(['message' => 'Marked as read.', 'notification' => $notification]);
    }

    public function markUnread(Request $request, int $id): JsonResponse
    {
        $notification = Notification::where('user_id', $request->user()->id)->find($id);

        if (!$notification) {
            return response()->json(['message' => 'Notification not found.'], 404);
        }

        $notification->update([
            'is_read' => false,
            'read_at' => null,
        ]);

        return response()->json(['message' => 'Marked as unread.', 'notification' => $notification]);
    }

    public function markAllRead(Request $request): JsonResponse
    {
        Notification::where('user_id', $request->user()->id)
            ->where('is_read', false)
            ->update([
                'is_read' => true,
                'read_at' => now(),
            ]);

        return response()->json(['message' => 'All notifications marked as read.']);
    }

    public function reportUpdates(Request $request, int $reportId): JsonResponse
    {
        $report = $request->user()->reports()->with(['category', 'community', 'incidents'])->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $incidentIds = $report->incidents->pluck('id');

        $updates = [];

        if ($incidentIds->isNotEmpty()) {
            $progressUpdates = IncidentProgressUpdate::whereIn('incident_id', $incidentIds)
                ->where('visibility', 'public')
                ->with('author:id,name')
                ->orderByDesc('created_at')
                ->limit(20)
                ->get()
                ->map(fn ($u) => [
                    'id' => $u->id,
                    'type' => 'progress',
                    'summary' => $u->progress_summary,
                    'status' => $u->progress_status,
                    'date' => $u->created_at->toIso8601String(),
                ]);

            $resolutions = IncidentResolution::whereIn('incident_id', $incidentIds)
                ->where('visibility', 'public')
                ->with('resolver:id,name')
                ->orderByDesc('created_at')
                ->limit(5)
                ->get()
                ->map(fn ($r) => [
                    'id' => $r->id,
                    'type' => 'resolution',
                    'summary' => $r->resolution_summary,
                    'actions_taken' => $r->actions_taken,
                    'date' => $r->created_at->toIso8601String(),
                ]);

            $updates = $progressUpdates->concat($resolutions)
                ->sortByDesc('date')
                ->values();
        }

        $notifications = Notification::where('user_id', $request->user()->id)
            ->where('report_id', $reportId)
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        $incidentSummary = null;
        if ($incidentIds->isNotEmpty()) {
            $incident = $report->incidents->first();
            if ($incident) {
                $incidentSummary = [
                    'reference' => $incident->reference,
                    'title' => $incident->title,
                    'response_status' => $incident->response_status ?? null,
                    'status' => $incident->status,
                ];
            }
        }

        return response()->json([
            'report' => [
                'id' => $report->id,
                'reference_number' => $report->reference_number,
                'description' => $report->description,
                'landmark' => $report->landmark,
                'status' => $report->status,
                'category' => $report->category,
                'community' => $report->community,
                'created_at' => $report->created_at,
            ],
            'incident_summary' => $incidentSummary,
            'updates' => $updates,
            'notifications' => $notifications,
        ]);
    }
}

<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Category;
use App\Models\Community;
use App\Models\Incident;
use App\Models\IncidentReport;
use App\Models\IncidentResolution;
use App\Models\NotificationDelivery;
use App\Models\Report;
use App\Models\ResolutionFeedback;
use App\Models\FeedbackReferral;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardAnalyticsController extends Controller
{
    public function summary(Request $request): JsonResponse
    {
        $user = $request->user();
        $communityId = $this->resolveScope($request, $user);
        $from = $request->input('from');
        $to = $request->input('to');
        $categoryId = $request->input('category_id');

        // Reports
        $rq = Report::query();
        $iq = Incident::query();
        if ($communityId) { $rq->where('community_id', $communityId); $iq->where('community_id', $communityId); }
        if ($categoryId) { $rq->where('category_id', $categoryId); $iq->where('category_id', $categoryId); }
        if ($from) { $rq->whereDate('created_at', '>=', $from); $iq->whereDate('created_at', '>=', $from); }
        if ($to) { $rq->whereDate('created_at', '<=', $to); $iq->whereDate('created_at', '<=', $to); }

        $totalReports = (clone $rq)->count();
        $totalIncidents = (clone $iq)->count();

        // Incident statuses
        $statuses = [
            'awaiting_acknowledgement', 'acknowledged', 'assigned',
            'under_investigation', 'planning_corrective_work', 'work_scheduled',
            'in_progress', 'awaiting_resolution', 'resolved',
        ];
        $incidentStatuses = [];
        foreach ($statuses as $s) {
            $incidentStatuses[$s] = (clone $iq)->where('response_status', $s)->count();
        }

        // Reports vs incidents
        $reportsLinked = (clone $rq)->whereHas('incidents')->count();
        $reportsPendingModeration = (clone $rq)->whereIn('review_status', ['pending', 'in_review', 'clarification'])->count();
        $incidentsWithMultipleReports = (clone $iq)->withCount('reports')->get()->where('reports_count', '>', 1)->count();

        // Feedback
        $fbq = ResolutionFeedback::where('is_current', true);
        if ($communityId) { $fbq->whereHas('report', fn ($q) => $q->where('community_id', $communityId)); }
        if ($from) { $fbq->whereDate('created_at', '>=', $from); }
        if ($to) { $fbq->whereDate('created_at', '<=', $to); }

        $feedbackReceived = (clone $fbq)->count();
        $requiringReview = (clone $fbq)->whereIn('review_status', ['awaiting_review', 'under_review', 'clarification_requested'])->count();

        // Community stats
        $communities = Community::all();
        $communityStats = [];
        foreach ($communities as $c) {
            if ($communityId && $c->id !== (int)$communityId) continue;

            $crq = Report::where('community_id', $c->id);
            $ciq = Incident::where('community_id', $c->id);
            $cfq = ResolutionFeedback::where('is_current', true)->whereHas('report', fn ($q) => $q->where('community_id', $c->id));
            if ($from) { $crq->whereDate('created_at', '>=', $from); $ciq->whereDate('created_at', '>=', $from); $cfq->whereDate('created_at', '>=', $from); }
            if ($to) { $crq->whereDate('created_at', '<=', $to); $ciq->whereDate('created_at', '<=', $to); $cfq->whereDate('created_at', '<=', $to); }

            $communityStats[] = [
                'community_id' => $c->id,
                'community_name' => $c->name,
                'reports' => (clone $crq)->count(),
                'incidents' => (clone $ciq)->count(),
                'unresolved' => (clone $ciq)->where('response_status', '!=', 'resolved')->count(),
                'resolved' => (clone $ciq)->where('response_status', 'resolved')->count(),
                'feedback' => (clone $cfq)->count(),
                'recurring' => (clone $cfq)->where('outcome', 'recurring')->count(),
            ];
        }

        // Category stats
        $categories = Category::where('active', true)->get();
        $categoryStats = [];
        foreach ($categories as $cat) {
            $catRq = Report::where('category_id', $cat->id);
            $catIq = Incident::where('category_id', $cat->id);
            if ($communityId) { $catRq->where('community_id', $communityId); $catIq->where('community_id', $communityId); }
            if ($from) { $catRq->whereDate('created_at', '>=', $from); $catIq->whereDate('created_at', '>=', $from); }
            if ($to) { $catRq->whereDate('created_at', '<=', $to); $catIq->whereDate('created_at', '<=', $to); }

            $rc = $catRq->count();
            $ic = $catIq->count();
            if ($rc > 0 || $ic > 0) {
                $categoryStats[] = [
                    'category_id' => $cat->id,
                    'category_name' => $cat->name,
                    'reports' => $rc,
                    'incidents' => $ic,
                ];
            }
        }

        return response()->json([
            'generated_at' => now()->toIso8601String(),
            'metrics' => [
                'total_reports' => $totalReports,
                'total_incidents' => $totalIncidents,
                'unacknowledged' => $incidentStatuses['awaiting_acknowledgement'],
                'under_investigation' => $incidentStatuses['under_investigation'],
                'work_in_progress' => $incidentStatuses['work_scheduled'] + $incidentStatuses['in_progress'],
                'resolved_incidents' => $incidentStatuses['resolved'],
                'feedback_received' => $feedbackReceived,
                'requiring_review' => $requiringReview,
            ],
            'reports_vs_incidents' => [
                'total_reports' => $totalReports,
                'reports_linked' => $reportsLinked,
                'reports_pending_moderation' => $reportsPendingModeration,
                'total_incidents' => $totalIncidents,
                'incidents_with_multiple_reports' => $incidentsWithMultipleReports,
            ],
            'incident_statuses' => $incidentStatuses,
            'community_stats' => $communityStats,
            'category_stats' => $categoryStats,
        ]);
    }

    public function performance(Request $request): JsonResponse
    {
        $user = $request->user();
        $communityId = $this->resolveScope($request, $user);
        $from = $request->input('from');
        $to = $request->input('to');

        // Acknowledgement performance
        $ackQuery = Incident::whereNotNull('acknowledged_at');
        if ($communityId) $ackQuery->where('community_id', $communityId);
        if ($from) $ackQuery->whereDate('created_at', '>=', $from);
        if ($to) $ackQuery->whereDate('created_at', '<=', $to);

        $ackHours = (clone $ackQuery)->selectRaw('TIMESTAMPDIFF(HOUR, created_at, acknowledged_at) as hours')->pluck('hours')->filter(fn ($h) => $h >= 0)->values();

        $totalAcknowledged = $ackHours->count();
        $avgAckHours = $totalAcknowledged > 0 ? round($ackHours->avg(), 1) : null;
        $medianAckHours = $totalAcknowledged > 0 ? round($this->median($ackHours->toArray()), 1) : null;

        $totalAwaiting = Incident::whereNull('acknowledged_at')
            ->when($communityId, fn ($q) => $q->where('community_id', $communityId))
            ->when($from, fn ($q) => $q->whereDate('created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('created_at', '<=', $to))
            ->count();

        // Assignment performance
        $assignHours = Incident::whereNotNull('assigned_at')
            ->when($communityId, fn ($q) => $q->where('community_id', $communityId))
            ->when($from, fn ($q) => $q->whereDate('created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('created_at', '<=', $to))
            ->selectRaw('TIMESTAMPDIFF(HOUR, created_at, assigned_at) as hours')
            ->pluck('hours')->filter(fn ($h) => $h >= 0)->values();

        $avgAssignHours = $assignHours->count() > 0 ? round($assignHours->avg(), 1) : null;

        // Resolution performance
        $resolvedIncidents = Incident::where('response_status', 'resolved')
            ->when($communityId, fn ($q) => $q->where('community_id', $communityId))
            ->when($from, fn ($q) => $q->whereDate('created_at', '>=', $from))
            ->when($to, fn ($q) => $q->whereDate('created_at', '<=', $to))
            ->pluck('id');

        $resHours = collect();
        if ($resolvedIncidents->isNotEmpty()) {
            $resHours = DB::table('incident_resolutions')
                ->join('incidents', 'incidents.id', '=', 'incident_resolutions.incident_id')
                ->whereIn('incident_resolutions.incident_id', $resolvedIncidents)
                ->selectRaw('incident_resolutions.incident_id, MIN(TIMESTAMPDIFF(HOUR, incidents.created_at, incident_resolutions.created_at)) as hours')
                ->groupBy('incident_resolutions.incident_id')
                ->pluck('hours')
                ->filter(fn ($h) => $h >= 0)
                ->values();
        }

        $avgResHours = $resHours->count() > 0 ? round($resHours->avg(), 1) : null;

        // Feedback distribution
        $fbBase = ResolutionFeedback::where('is_current', true);
        if ($communityId) $fbBase->whereHas('report', fn ($q) => $q->where('community_id', $communityId));
        if ($from) $fbBase->whereDate('created_at', '>=', $from);
        if ($to) $fbBase->whereDate('created_at', '<=', $to);

        $fbTotal = (clone $fbBase)->count();
        $fbResolved = (clone $fbBase)->where('outcome', 'resolved')->count();
        $fbUnresolved = (clone $fbBase)->where('outcome', 'unresolved')->count();
        $fbPartly = (clone $fbBase)->where('outcome', 'partly_improved')->count();
        $fbRecurring = (clone $fbBase)->where('outcome', 'recurring')->count();
        $fbAwaitingReview = (clone $fbBase)->whereIn('review_status', ['awaiting_review', 'under_review', 'clarification_requested'])->count();
        $fbReferred = FeedbackReferral::when($communityId, fn ($q) => $q->whereHas('feedback.report', fn ($rq) => $rq->where('community_id', $communityId)))->count();

        $confirmRate = $fbTotal > 0 ? round(($fbResolved / $fbTotal) * 100, 1) : null;

        // Trends (last 6 months)
        $trends = [];
        for ($i = 5; $i >= 0; $i--) {
            $month = now()->subMonths($i);
            $y = $month->year;
            $m = $month->month;
            $label = $month->format('Y-m');

            $rCount = Report::whereYear('created_at', $y)->whereMonth('created_at', $m)
                ->when($communityId, fn ($q) => $q->where('community_id', $communityId))->count();
            $iCreated = Incident::whereYear('created_at', $y)->whereMonth('created_at', $m)
                ->when($communityId, fn ($q) => $q->where('community_id', $communityId))->count();
            $iAcked = Incident::whereYear('acknowledged_at', $y)->whereMonth('acknowledged_at', $m)->whereNotNull('acknowledged_at')
                ->when($communityId, fn ($q) => $q->where('community_id', $communityId))->count();
            $iResolved = IncidentResolution::whereYear('created_at', $y)->whereMonth('created_at', $m)
                ->when($communityId, fn ($q) => $q->whereHas('incident', fn ($iq) => $iq->where('community_id', $communityId)))->count();

            $trends[] = [
                'period' => $label,
                'reports' => $rCount,
                'incidents_created' => $iCreated,
                'incidents_acknowledged' => $iAcked,
                'incidents_resolved' => $iResolved,
            ];
        }

        // Recent activity (last 20)
        $activityQuery = AuditLog::with('user:id,name,role')
            ->orderByDesc('created_at')
            ->limit(20);

        if (!in_array($user->role, ['admin'])) {
            $activityQuery->whereIn('auditable_type', ['Report', 'Incident', 'ResolutionFeedback']);
        }

        $recentActivity = $activityQuery->get()->map(fn ($log) => [
            'id' => $log->id,
            'action' => $log->action,
            'user_name' => $log->user->name ?? 'System',
            'user_role' => $log->user->role ?? '',
            'auditable_type' => $log->auditable_type,
            'auditable_id' => $log->auditable_id,
            'created_at' => $log->created_at->toIso8601String(),
        ]);

        return response()->json([
            'generated_at' => now()->toIso8601String(),
            'acknowledgement' => [
                'total_acknowledged' => $totalAcknowledged,
                'total_awaiting' => $totalAwaiting,
                'avg_hours' => $avgAckHours,
                'median_hours' => $medianAckHours,
            ],
            'assignment' => [
                'avg_hours' => $avgAssignHours,
            ],
            'resolution' => [
                'total_resolved' => $resolvedIncidents->count(),
                'avg_hours' => $avgResHours,
            ],
            'feedback' => [
                'total' => $fbTotal,
                'resolved' => $fbResolved,
                'unresolved' => $fbUnresolved,
                'partly_improved' => $fbPartly,
                'recurring' => $fbRecurring,
                'awaiting_review' => $fbAwaitingReview,
                'referred' => $fbReferred,
                'confirmation_rate' => $confirmRate,
            ],
            'trends' => $trends,
            'recent_activity' => $recentActivity,
        ]);
    }

    public function audit(Request $request): JsonResponse
    {
        if (!in_array($request->user()->role, ['admin'])) {
            return response()->json(['message' => 'Restricted to administrators.'], 403);
        }

        $query = AuditLog::with('user:id,name,role')->orderByDesc('created_at');

        if ($request->filled('from')) {
            $query->whereDate('created_at', '>=', $request->from);
        }
        if ($request->filled('to')) {
            $query->whereDate('created_at', '<=', $request->to);
        }
        if ($request->filled('user_id')) {
            $query->where('user_id', $request->user_id);
        }
        if ($request->filled('action')) {
            $query->where('action', 'like', "%{$request->action}%");
        }
        if ($request->filled('auditable_type')) {
            $query->where('auditable_type', $request->auditable_type);
        }
        if ($request->filled('auditable_id')) {
            $query->where('auditable_id', $request->auditable_id);
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('action', 'like', "%{$s}%")
                  ->orWhere('auditable_type', 'like', "%{$s}%")
                  ->orWhere('reason', 'like', "%{$s}%");
            });
        }

        $logs = $query->paginate(30);

        return response()->json($logs);
    }

    public function deliveryStats(Request $request): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json(['message' => 'Restricted to administrators.'], 403);
        }

        $from = $request->input('from');
        $to = $request->input('to');

        $query = NotificationDelivery::query();
        if ($from) $query->whereDate('created_at', '>=', $from);
        if ($to) $query->whereDate('created_at', '<=', $to);

        $total = (clone $query)->count();
        $delivered = (clone $query)->where('status', 'delivered')->count();
        $failed = (clone $query)->where('status', 'failed')->count();
        $queued = (clone $query)->where('status', 'queued')->count();

        $byChannel = [];
        foreach (['sms', 'whatsapp'] as $ch) {
            $cq = (clone $query)->where('channel', $ch);
            $byChannel[$ch] = [
                'total' => (clone $cq)->count(),
                'delivered' => (clone $cq)->where('status', 'delivered')->count(),
                'failed' => (clone $cq)->where('status', 'failed')->count(),
            ];
        }

        $recent = NotificationDelivery::with('user:id,name')
            ->orderByDesc('created_at')
            ->limit(20)
            ->get()
            ->map(fn ($d) => [
                'id' => $d->id,
                'user_name' => $d->user->name ?? 'Unknown',
                'channel' => $d->channel,
                'recipient' => $d->recipient,
                'status' => $d->status,
                'attempts' => $d->attempts,
                'error_message' => $d->error_message,
                'created_at' => $d->created_at->toIso8601String(),
            ]);

        return response()->json([
            'generated_at' => now()->toIso8601String(),
            'totals' => compact('total', 'delivered', 'failed', 'queued'),
            'by_channel' => $byChannel,
            'recent_deliveries' => $recent,
        ]);
    }

    private function resolveScope(Request $request, User $user): ?int
    {
        if ($request->filled('community_id') && in_array($user->role, ['admin', 'moderator'])) {
            return (int) $request->community_id;
        }

        if ($user->role === 'institutional_staff' && $user->community_id) {
            return $user->community_id;
        }

        if ($request->filled('community_id')) {
            return (int) $request->community_id;
        }

        return null;
    }

    private function median(array $values): float
    {
        sort($values);
        $count = count($values);
        if ($count === 0) return 0;
        $mid = (int) floor($count / 2);
        return $count % 2 === 0
            ? ($values[$mid - 1] + $values[$mid]) / 2
            : $values[$mid];
    }
}

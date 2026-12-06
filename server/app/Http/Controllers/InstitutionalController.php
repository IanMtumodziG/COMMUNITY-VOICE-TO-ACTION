<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Incident;
use App\Models\IncidentAcknowledgement;
use App\Models\IncidentAssignment;
use App\Models\IncidentInvestigation;
use App\Models\IncidentPlannedWork;
use App\Models\IncidentProgressUpdate;
use App\Models\IncidentResolution;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InstitutionalController extends Controller
{
    public function __construct(private NotificationService $notifications)
    {
    }

    // ── Dashboard stats ──

    public function stats(Request $request): JsonResponse
    {
        $query = Incident::query();
        $this->scopeToUser($query, $request->user());

        $all = (clone $query)->count();
        $awaiting = (clone $query)->where('response_status', 'awaiting_acknowledgement')->count();
        $acknowledged = (clone $query)->where('response_status', 'acknowledged')->count();
        $assigned = (clone $query)->where('response_status', 'assigned')->count();
        $investigating = (clone $query)->where('response_status', 'under_investigation')->count();
        $planning = (clone $query)->where('response_status', 'planning_corrective_work')->count();
        $inProgress = (clone $query)->whereIn('response_status', ['work_scheduled', 'in_progress'])->count();
        $resolved = (clone $query)->where('response_status', 'resolved')->count();

        return response()->json([
            'total' => $all,
            'awaiting_acknowledgement' => $awaiting,
            'acknowledged' => $acknowledged,
            'assigned' => $assigned,
            'under_investigation' => $investigating,
            'planning' => $planning,
            'in_progress' => $inProgress,
            'resolved' => $resolved,
        ]);
    }

    // ── Incident queue ──

    public function queue(Request $request): JsonResponse
    {
        $query = Incident::with(['category', 'community', 'assignee:id,name'])
            ->withCount('reports');

        $this->scopeToUser($query, $request->user());

        if ($request->filled('community_id')) {
            $query->where('community_id', $request->community_id);
        }
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }
        if ($request->filled('response_status')) {
            $query->where('response_status', $request->response_status);
        }
        if ($request->filled('assigned_to')) {
            $query->where('assigned_to', $request->assigned_to);
        }
        if ($request->filled('acknowledged')) {
            if ($request->acknowledged === 'yes') {
                $query->whereNotNull('acknowledged_by');
            } else {
                $query->whereNull('acknowledged_by');
            }
        }
        if ($request->filled('unassigned') && $request->unassigned === 'true') {
            $query->whereNull('assigned_to');
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('reference', 'like', "%{$s}%")
                  ->orWhere('title', 'like', "%{$s}%")
                  ->orWhere('location_description', 'like', "%{$s}%");
            });
        }

        $incidents = $query->orderByDesc('updated_at')->paginate(20);

        return response()->json($incidents);
    }

    // ── Incident detail ──

    public function show(Request $request, int $id): JsonResponse
    {
        $incident = Incident::with([
            'category', 'community', 'creator:id,name',
            'acknowledger:id,name', 'assignee:id,name', 'assigner:id,name',
            'reports.category', 'reports.community',
            'acknowledgements.acknowledger:id,name',
            'assignments.officer:id,name', 'assignments.assigner:id,name',
        ])->find($id);

        if (!$incident || !$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $investigations = IncidentInvestigation::with('officer:id,name')
            ->where('incident_id', $id)
            ->orderByDesc('created_at')
            ->get();

        $plannedWork = IncidentPlannedWork::with(['creator:id,name', 'responsibleOfficer:id,name', 'approver:id,name'])
            ->where('incident_id', $id)
            ->orderByDesc('created_at')
            ->get();

        $progressUpdates = IncidentProgressUpdate::with('author:id,name')
            ->where('incident_id', $id)
            ->orderByDesc('created_at')
            ->get();

        $resolutions = IncidentResolution::with('resolver:id,name')
            ->where('incident_id', $id)
            ->orderByDesc('created_at')
            ->get();

        $user = $request->user();
        $isStaff = in_array($user->role, ['institutional_staff', 'admin']);

        if ($isStaff) {
            $investigations->each(fn ($inv) => $inv->makeVisible('internal_notes'));
        } else {
            $investigations = $investigations->where('visibility', 'public')->values();
            $plannedWork = $plannedWork->where('visibility', 'public')->values();
            $progressUpdates = $progressUpdates->where('visibility', 'public')->values();
        }

        AuditLog::record($user->id, 'incident.viewed_institutional', 'Incident', $id);

        return response()->json([
            'incident' => $incident,
            'investigations' => $investigations,
            'planned_work' => $plannedWork,
            'progress_updates' => $progressUpdates,
            'resolutions' => $resolutions,
        ]);
    }

    // ── Acknowledge ──

    public function acknowledge(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'note' => ['nullable', 'string', 'max:2000'],
            'version' => ['required', 'integer'],
        ]);

        return DB::transaction(function () use ($request, $id, $validated) {
            $incident = Incident::lockForUpdate()->find($id);

            if (!$incident || !$this->canAccess($incident, $request->user())) {
                return response()->json(['message' => 'Incident not found.'], 404);
            }

            if ((int) $incident->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'Incident has been modified. Please reload.',
                    'current_version' => $incident->version,
                ], 409);
            }

            if ($incident->acknowledged_by) {
                return response()->json(['message' => 'Incident already acknowledged.'], 422);
            }

            $existing = IncidentAcknowledgement::where('incident_id', $id)
                ->where('acknowledged_by', $request->user()->id)
                ->first();

            if ($existing) {
                return response()->json(['message' => 'You have already acknowledged this incident.'], 422);
            }

            IncidentAcknowledgement::create([
                'incident_id' => $incident->id,
                'acknowledged_by' => $request->user()->id,
                'note' => $validated['note'] ?? null,
                'acknowledged_at' => now(),
            ]);

            $previousStatus = $incident->response_status;
            $incident->acknowledged_by = $request->user()->id;
            $incident->acknowledged_at = now();
            $incident->response_status = 'acknowledged';
            $incident->version = $incident->version + 1;
            $incident->save();

            AuditLog::record(
                $request->user()->id,
                'incident.acknowledged',
                'Incident',
                $incident->id,
                ['response_status' => $previousStatus],
                ['response_status' => 'acknowledged'],
                $validated['note'] ?? null
            );

            $this->notifications->notifyForIncident($incident->id, 'incident.acknowledged');

            return response()->json([
                'message' => 'Incident acknowledged.',
                'incident' => $incident->fresh(['category', 'community', 'acknowledger:id,name']),
            ]);
        });
    }

    // ── Assign ──

    public function assign(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'assigned_to' => ['required', 'exists:users,id'],
            'note' => ['nullable', 'string', 'max:2000'],
            'due_date' => ['nullable', 'date', 'after_or_equal:today'],
            'priority' => ['nullable', 'in:low,medium,high,urgent'],
            'version' => ['required', 'integer'],
        ]);

        $officer = User::find($validated['assigned_to']);
        if (!$officer || !in_array($officer->role, ['institutional_staff', 'admin'])) {
            return response()->json(['message' => 'Officer must be institutional staff or admin.'], 422);
        }

        return DB::transaction(function () use ($request, $id, $validated, $officer) {
            $incident = Incident::lockForUpdate()->find($id);

            if (!$incident || !$this->canAccess($incident, $request->user())) {
                return response()->json(['message' => 'Incident not found.'], 404);
            }

            if ((int) $incident->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'Incident has been modified. Please reload.',
                    'current_version' => $incident->version,
                ], 409);
            }

            if ($officer->community_id && $officer->community_id !== $incident->community_id) {
                return response()->json(['message' => 'Officer is not in the same community scope.'], 422);
            }

            if ($incident->assigned_to) {
                IncidentAssignment::where('incident_id', $incident->id)
                    ->where('status', 'active')
                    ->update(['status' => 'reassigned']);
            }

            IncidentAssignment::create([
                'incident_id' => $incident->id,
                'assigned_to' => $officer->id,
                'assigned_by' => $request->user()->id,
                'note' => $validated['note'] ?? null,
                'due_date' => $validated['due_date'] ?? null,
                'priority' => $validated['priority'] ?? null,
            ]);

            $previousStatus = $incident->response_status;
            $incident->assigned_to = $officer->id;
            $incident->assigned_by = $request->user()->id;
            $incident->assigned_at = now();
            if (in_array($incident->response_status, ['awaiting_acknowledgement', 'acknowledged'])) {
                $incident->response_status = 'assigned';
            }
            $incident->version = $incident->version + 1;
            $incident->save();

            AuditLog::record(
                $request->user()->id,
                'incident.assigned',
                'Incident',
                $incident->id,
                ['response_status' => $previousStatus, 'assigned_to' => null],
                ['response_status' => $incident->response_status, 'assigned_to' => $officer->id],
                $validated['note'] ?? null
            );

            $this->notifications->notifyForIncident($incident->id, 'incident.assigned');

            return response()->json([
                'message' => 'Incident assigned to ' . $officer->name . '.',
                'incident' => $incident->fresh(['category', 'community', 'assignee:id,name']),
            ]);
        });
    }

    // ── Update response status ──

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'response_status' => ['required', 'string'],
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
            'version' => ['required', 'integer'],
        ]);

        return DB::transaction(function () use ($request, $id, $validated) {
            $incident = Incident::lockForUpdate()->find($id);

            if (!$incident || !$this->canAccess($incident, $request->user())) {
                return response()->json(['message' => 'Incident not found.'], 404);
            }

            if ((int) $incident->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'Incident has been modified. Please reload.',
                    'current_version' => $incident->version,
                ], 409);
            }

            if (!$incident->canTransitionTo($validated['response_status'])) {
                return response()->json([
                    'message' => "Cannot transition from '{$incident->response_status}' to '{$validated['response_status']}'.",
                ], 422);
            }

            $previous = $incident->response_status;
            $incident->response_status = $validated['response_status'];
            $incident->version = $incident->version + 1;
            $incident->save();

            AuditLog::record(
                $request->user()->id,
                'incident.status_changed',
                'Incident',
                $incident->id,
                ['response_status' => $previous],
                ['response_status' => $validated['response_status']],
                $validated['reason']
            );

            return response()->json([
                'message' => 'Status updated.',
                'incident' => $incident->fresh(['category', 'community']),
            ]);
        });
    }

    // ── Investigation ──

    public function addInvestigation(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'summary' => ['required', 'string', 'min:10', 'max:5000'],
            'findings' => ['nullable', 'string', 'max:5000'],
            'status' => ['required', 'in:not_started,in_progress,awaiting_information,completed'],
            'visibility' => ['required', 'in:public,internal'],
            'internal_notes' => ['nullable', 'string', 'max:5000'],
            'investigation_date' => ['nullable', 'date'],
        ]);

        $incident = Incident::find($id);
        if (!$incident || !$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $investigation = IncidentInvestigation::create([
            'incident_id' => $incident->id,
            'investigating_officer' => $request->user()->id,
            'summary' => $validated['summary'],
            'findings' => $validated['findings'] ?? null,
            'status' => $validated['status'],
            'visibility' => $validated['visibility'],
            'internal_notes' => $validated['internal_notes'] ?? null,
            'investigation_date' => $validated['investigation_date'] ?? now()->toDateString(),
        ]);

        if (in_array($incident->response_status, ['assigned'])) {
            $incident->response_status = 'under_investigation';
            $incident->version = $incident->version + 1;
            $incident->save();
        }

        AuditLog::record(
            $request->user()->id,
            'incident.investigation_added',
            'Incident',
            $incident->id,
            null,
            ['investigation_id' => $investigation->id, 'status' => $validated['status']]
        );

        $investigation->load('officer:id,name');

        if ($validated['visibility'] === 'public') {
            $eventType = $validated['status'] === 'completed'
                ? 'incident.investigation_completed'
                : 'incident.investigation_started';
            $this->notifications->notifyForIncident($incident->id, $eventType);
        }

        return response()->json([
            'message' => 'Investigation record added.',
            'investigation' => $investigation,
        ], 201);
    }

    // ── Planned work ──

    public function addPlannedWork(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'work_description' => ['required', 'string', 'min:10', 'max:5000'],
            'proposed_action' => ['nullable', 'string', 'max:5000'],
            'responsible_officer' => ['nullable', 'exists:users,id'],
            'expected_start_date' => ['nullable', 'date'],
            'expected_completion_date' => ['nullable', 'date', 'after_or_equal:expected_start_date'],
            'resources' => ['nullable', 'string', 'max:2000'],
            'planning_notes' => ['nullable', 'string', 'max:5000'],
            'visibility' => ['required', 'in:public,internal'],
        ]);

        $incident = Incident::find($id);
        if (!$incident || !$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $work = IncidentPlannedWork::create([
            'incident_id' => $incident->id,
            'created_by' => $request->user()->id,
            'work_description' => $validated['work_description'],
            'proposed_action' => $validated['proposed_action'] ?? null,
            'responsible_officer' => $validated['responsible_officer'] ?? null,
            'expected_start_date' => $validated['expected_start_date'] ?? null,
            'expected_completion_date' => $validated['expected_completion_date'] ?? null,
            'resources' => $validated['resources'] ?? null,
            'planning_notes' => $validated['planning_notes'] ?? null,
            'visibility' => $validated['visibility'],
        ]);

        if (in_array($incident->response_status, ['under_investigation'])) {
            $incident->response_status = 'planning_corrective_work';
            $incident->version = $incident->version + 1;
            $incident->save();
        }

        AuditLog::record(
            $request->user()->id,
            'incident.planned_work_added',
            'Incident',
            $incident->id,
            null,
            ['planned_work_id' => $work->id]
        );

        $work->load(['creator:id,name', 'responsibleOfficer:id,name']);

        if ($validated['visibility'] === 'public') {
            $this->notifications->notifyForIncident($incident->id, 'incident.work_planned');
        }

        return response()->json([
            'message' => 'Planned work recorded.',
            'planned_work' => $work,
        ], 201);
    }

    public function approvePlannedWork(Request $request, int $incidentId, int $workId): JsonResponse
    {
        $validated = $request->validate([
            'approval_status' => ['required', 'in:approved,rejected'],
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);

        $incident = Incident::find($incidentId);
        if (!$incident || !$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $work = IncidentPlannedWork::where('incident_id', $incidentId)->find($workId);
        if (!$work) {
            return response()->json(['message' => 'Planned work not found.'], 404);
        }

        if ($work->created_by === $request->user()->id && $request->user()->role !== 'admin') {
            return response()->json(['message' => 'Cannot approve your own planned work.'], 422);
        }

        $previousStatus = $work->approval_status;
        $work->approval_status = $validated['approval_status'];
        $work->approved_by = $request->user()->id;
        $work->approved_at = now();
        $work->save();

        AuditLog::record(
            $request->user()->id,
            'incident.planned_work_' . $validated['approval_status'],
            'Incident',
            $incident->id,
            ['approval_status' => $previousStatus],
            ['approval_status' => $validated['approval_status'], 'planned_work_id' => $work->id],
            $validated['reason'] ?? null
        );

        return response()->json([
            'message' => 'Work plan ' . $validated['approval_status'] . '.',
            'planned_work' => $work->fresh(['creator:id,name', 'approver:id,name']),
        ]);
    }

    // ── Progress updates ──

    public function addProgress(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'progress_summary' => ['required', 'string', 'min:10', 'max:5000'],
            'work_completed' => ['nullable', 'string', 'max:5000'],
            'challenges' => ['nullable', 'string', 'max:5000'],
            'next_steps' => ['nullable', 'string', 'max:5000'],
            'expected_completion_date' => ['nullable', 'date'],
            'progress_status' => ['required', 'in:not_started,work_scheduled,in_progress,delayed,temporarily_paused,completed_awaiting_verification'],
            'visibility' => ['required', 'in:public,internal'],
        ]);

        $incident = Incident::find($id);
        if (!$incident || !$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $update = IncidentProgressUpdate::create([
            'incident_id' => $incident->id,
            'updated_by' => $request->user()->id,
            'progress_summary' => $validated['progress_summary'],
            'work_completed' => $validated['work_completed'] ?? null,
            'challenges' => $validated['challenges'] ?? null,
            'next_steps' => $validated['next_steps'] ?? null,
            'expected_completion_date' => $validated['expected_completion_date'] ?? null,
            'progress_status' => $validated['progress_status'],
            'visibility' => $validated['visibility'],
        ]);

        AuditLog::record(
            $request->user()->id,
            'incident.progress_updated',
            'Incident',
            $incident->id,
            null,
            ['progress_update_id' => $update->id, 'progress_status' => $validated['progress_status']]
        );

        $update->load('author:id,name');

        if ($validated['visibility'] === 'public') {
            $this->notifications->notifyForIncident($incident->id, 'incident.progress_updated');
        }

        return response()->json([
            'message' => 'Progress update recorded.',
            'progress_update' => $update,
        ], 201);
    }

    // ── Resolution ──

    public function resolve(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'resolution_summary' => ['required', 'string', 'min:10', 'max:5000'],
            'actions_taken' => ['required', 'string', 'min:10', 'max:5000'],
            'resolution_date' => ['required', 'date'],
            'supporting_notes' => ['nullable', 'string', 'max:5000'],
            'visibility' => ['required', 'in:public,internal'],
            'version' => ['required', 'integer'],
        ]);

        return DB::transaction(function () use ($request, $id, $validated) {
            $incident = Incident::lockForUpdate()->find($id);

            if (!$incident || !$this->canAccess($incident, $request->user())) {
                return response()->json(['message' => 'Incident not found.'], 404);
            }

            if ((int) $incident->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'Incident has been modified. Please reload.',
                    'current_version' => $incident->version,
                ], 409);
            }

            if ($incident->response_status === 'resolved') {
                return response()->json(['message' => 'Incident is already resolved.'], 422);
            }

            $resolution = IncidentResolution::create([
                'incident_id' => $incident->id,
                'resolved_by' => $request->user()->id,
                'resolution_summary' => $validated['resolution_summary'],
                'actions_taken' => $validated['actions_taken'],
                'resolution_date' => $validated['resolution_date'],
                'supporting_notes' => $validated['supporting_notes'] ?? null,
                'visibility' => $validated['visibility'],
            ]);

            $previous = $incident->response_status;
            $incident->response_status = 'resolved';
            $incident->status = 'resolved';
            $incident->version = $incident->version + 1;
            $incident->save();

            AuditLog::record(
                $request->user()->id,
                'incident.resolved',
                'Incident',
                $incident->id,
                ['response_status' => $previous, 'status' => 'open'],
                ['response_status' => 'resolved', 'status' => 'resolved'],
                $validated['resolution_summary']
            );

            $this->notifications->notifyForIncident($incident->id, 'incident.resolved');

            return response()->json([
                'message' => 'Incident resolved.',
                'resolution' => $resolution->load('resolver:id,name'),
                'incident' => $incident->fresh(['category', 'community']),
            ]);
        });
    }

    // ── Response history (chronological) ──

    public function history(Request $request, int $id): JsonResponse
    {
        $incident = Incident::find($id);
        if (!$incident || !$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $logs = AuditLog::with('user:id,name')
            ->where('auditable_type', 'Incident')
            ->where('auditable_id', $id)
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return response()->json($logs);
    }

    // ── Eligible officers (for assignment dropdown) ──

    public function eligibleOfficers(Request $request, int $id): JsonResponse
    {
        $incident = Incident::find($id);
        if (!$incident) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        $officers = User::whereIn('role', ['institutional_staff', 'admin'])
            ->where(function ($q) use ($incident) {
                $q->where('community_id', $incident->community_id)
                  ->orWhereNull('community_id');
            })
            ->select('id', 'name', 'role', 'community_id')
            ->orderBy('name')
            ->get();

        return response()->json($officers);
    }

    // ── Helpers ──

    // ── Update priority ──

    public function updatePriority(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'priority' => ['required', 'string', 'in:low,normal,high,urgent'],
            'version' => ['required', 'integer'],
        ]);

        return DB::transaction(function () use ($request, $id, $validated) {
            $incident = Incident::lockForUpdate()->find($id);

            if (!$incident || !$this->canAccess($incident, $request->user())) {
                return response()->json(['message' => 'Incident not found.'], 404);
            }

            if ((int) $incident->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'Incident has been modified. Please reload.',
                    'current_version' => $incident->version,
                ], 409);
            }

            $previousPriority = $incident->priority;
            $incident->priority = $validated['priority'];
            $incident->setDeadlinesFromPriority();
            $incident->version = $incident->version + 1;
            $incident->save();

            AuditLog::record(
                $request->user()->id,
                'incident.priority_changed',
                'Incident',
                $incident->id,
                ['priority' => $previousPriority],
                ['priority' => $validated['priority']]
            );

            return response()->json([
                'message' => 'Priority updated.',
                'incident' => $incident->fresh(['category', 'community']),
            ]);
        });
    }

    // ── Escalation check ──

    public function escalationCheck(): JsonResponse
    {
        $overdue = [];

        $unacknowledged = Incident::whereNull('acknowledged_by')
            ->whereNotNull('acknowledgement_deadline')
            ->where('acknowledgement_deadline', '<', now())
            ->whereNull('escalated_at')
            ->get();

        foreach ($unacknowledged as $incident) {
            $incident->escalated_at = now();
            $incident->escalation_reason = 'Acknowledgement deadline exceeded';
            $incident->save();

            $this->notifications->notifyForIncident($incident->id, 'incident.escalated');

            AuditLog::record(
                null,
                'incident.auto_escalated',
                'Incident',
                $incident->id,
                null,
                ['reason' => 'acknowledgement_overdue', 'priority' => $incident->priority]
            );

            $overdue[] = [
                'id' => $incident->id,
                'reference' => $incident->reference,
                'type' => 'acknowledgement_overdue',
                'priority' => $incident->priority,
                'deadline' => $incident->acknowledgement_deadline,
            ];
        }

        $unresolved = Incident::where('response_status', '!=', 'resolved')
            ->whereNotNull('resolution_deadline')
            ->where('resolution_deadline', '<', now())
            ->whereNull('escalated_at')
            ->get();

        foreach ($unresolved as $incident) {
            $incident->escalated_at = now();
            $incident->escalation_reason = 'Resolution deadline exceeded';
            $incident->save();

            $this->notifications->notifyForIncident($incident->id, 'incident.escalated');

            AuditLog::record(
                null,
                'incident.auto_escalated',
                'Incident',
                $incident->id,
                null,
                ['reason' => 'resolution_overdue', 'priority' => $incident->priority]
            );

            $overdue[] = [
                'id' => $incident->id,
                'reference' => $incident->reference,
                'type' => 'resolution_overdue',
                'priority' => $incident->priority,
                'deadline' => $incident->resolution_deadline,
            ];
        }

        return response()->json([
            'checked_at' => now()->toIso8601String(),
            'escalated_count' => count($overdue),
            'escalated' => $overdue,
        ]);
    }

    public function reopen(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:500'],
            'version' => ['required', 'integer'],
        ]);

        $incident = Incident::find($id);
        if (!$incident) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        if (!$this->canAccess($incident, $request->user())) {
            return response()->json(['message' => 'Access denied.'], 403);
        }

        if ($incident->response_status !== 'resolved') {
            return response()->json(['message' => 'Only resolved incidents can be reopened.'], 422);
        }

        return DB::transaction(function () use ($request, $incident, $validated) {
            $locked = Incident::lockForUpdate()->find($incident->id);

            if ((int) $locked->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'Incident modified by another user. Please reload.',
                    'current_version' => $locked->version,
                ], 409);
            }

            $previousStatus = $locked->response_status;
            $locked->response_status = 'acknowledged';
            $locked->reopened_at = now();
            $locked->reopen_reason = $validated['reason'];
            $locked->reopened_by = $request->user()->id;
            $locked->version = $locked->version + 1;
            $locked->save();

            AuditLog::record(
                $request->user()->id,
                'incident.reopened',
                'Incident',
                $locked->id,
                ['response_status' => $previousStatus],
                ['response_status' => 'acknowledged'],
                $validated['reason']
            );

            (new NotificationService())->notifyForIncident(
                $locked->id,
                'incident.escalated',
                'The resolved issue has been reopened: ' . $validated['reason']
            );

            return response()->json([
                'message' => 'Incident reopened.',
                'incident' => $locked->fresh()->load(['category', 'community']),
            ]);
        });
    }

    private function scopeToUser($query, User $user): void
    {
        if ($user->role === 'admin') {
            return;
        }

        if ($user->community_id) {
            $query->where('community_id', $user->community_id);
        }
    }

    private function canAccess(Incident $incident, User $user): bool
    {
        if ($user->role === 'admin') {
            return true;
        }

        if (!in_array($user->role, ['institutional_staff', 'admin'])) {
            return false;
        }

        if ($user->community_id && $user->community_id !== $incident->community_id) {
            return false;
        }

        return true;
    }
}

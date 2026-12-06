<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\ClarificationRequest;
use App\Models\Incident;
use App\Models\IncidentReport;
use App\Models\ModerationDecision;
use App\Models\Report;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ModerationController extends Controller
{
    public function assistedReport(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'category_id' => ['required', 'exists:categories,id'],
            'community_id' => ['required', 'exists:communities,id'],
            'description' => ['required', 'string', 'min:10', 'max:5000'],
            'landmark' => ['required', 'string', 'min:5', 'max:500'],
            'contact_info' => ['nullable', 'string', 'max:500'],
            'resident_name' => ['required', 'string', 'max:255'],
            'resident_phone' => ['nullable', 'string', 'max:30'],
            'on_behalf_of_user_id' => ['nullable', 'exists:users,id'],
        ]);

        $report = Report::create([
            'reference_number' => Report::generateReference(),
            'user_id' => $validated['on_behalf_of_user_id'] ?? null,
            'category_id' => $validated['category_id'],
            'community_id' => $validated['community_id'],
            'description' => $validated['description'],
            'landmark' => $validated['landmark'],
            'contact_info' => $validated['contact_info'] ?? null,
            'guest_name' => $validated['resident_name'],
            'guest_phone' => $validated['resident_phone'] ?? null,
        ]);

        AuditLog::record(
            $request->user()->id,
            'report.assisted_submission',
            'Report',
            $report->id,
            null,
            [
                'resident_name' => $validated['resident_name'],
                'on_behalf_of_user_id' => $validated['on_behalf_of_user_id'] ?? null,
            ],
            'Assisted report submitted by moderator on behalf of resident'
        );

        $report->load(['category', 'community']);

        return response()->json([
            'message' => 'Assisted report submitted successfully.',
            'report' => $report,
        ], 201);
    }

    public function queue(Request $request): JsonResponse
    {
        $query = Report::with(['category', 'community'])
            ->withCount('attachments');

        if ($request->filled('community_id')) {
            $query->where('community_id', $request->community_id);
        }
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }
        if ($request->filled('review_status')) {
            $query->where('review_status', $request->review_status);
        }
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('reference_number', 'like', "%{$search}%")
                  ->orWhere('landmark', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        $reports = $query->orderByDesc('created_at')->paginate(20);

        return response()->json($reports);
    }

    public function stats(): JsonResponse
    {
        $stats = [
            'pending' => Report::where('review_status', 'pending')->count(),
            'in_review' => Report::where('review_status', 'in_review')->count(),
            'clarification' => Report::where('review_status', 'clarification')->count(),
            'linked' => Report::where('review_status', 'linked')->count(),
            'reviewed' => Report::where('review_status', 'reviewed')->count(),
            'total' => Report::count(),
        ];

        return response()->json($stats);
    }

    public function showReport(Request $request, int $id): JsonResponse
    {
        $report = Report::with([
            'category', 'community', 'location', 'attachments',
            'moderationDecisions.moderator', 'clarifications',
        ])->find($id);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        AuditLog::record(
            $request->user()->id,
            'report.viewed_for_review',
            'Report',
            $report->id
        );

        return response()->json($report);
    }

    public function relatedReports(int $id): JsonResponse
    {
        $report = Report::with(['location'])->find($id);
        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $candidates = Report::with(['category', 'community', 'location'])
            ->where('id', '!=', $report->id)
            ->where('community_id', $report->community_id)
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        $scored = $candidates->map(function ($candidate) use ($report) {
            $reasons = [];
            $score = 0;

            if ($candidate->category_id === $report->category_id) {
                $reasons[] = 'Same category';
                $score += 30;
            }

            $reasons[] = 'Same community';
            $score += 10;

            if ($this->textSimilarity($candidate->landmark, $report->landmark) > 0.4) {
                $reasons[] = 'Similar landmark';
                $score += 25;
            }

            if ($this->textSimilarity($candidate->description, $report->description) > 0.3) {
                $reasons[] = 'Similar description';
                $score += 20;
            }

            $daysDiff = abs($candidate->created_at->diffInDays($report->created_at));
            if ($daysDiff <= 7) {
                $reasons[] = 'Submitted within ' . ($daysDiff === 0 ? 'the same day' : $daysDiff . ' day(s)');
                $score += 15;
            }

            if ($report->location && $candidate->location) {
                $distance = $this->haversineDistance(
                    $report->location->latitude, $report->location->longitude,
                    $candidate->location->latitude, $candidate->location->longitude
                );
                if ($distance < 500) {
                    $reasons[] = 'Within ' . round($distance) . 'm';
                    $score += 25;
                }
            } elseif (!$report->location || !$candidate->location) {
                $reasons[] = 'GPS comparison unavailable';
            }

            return [
                'report' => $candidate,
                'score' => $score,
                'reasons' => $reasons,
            ];
        })->filter(fn ($r) => $r['score'] >= 30)
          ->sortByDesc('score')
          ->values()
          ->take(10);

        return response()->json($scored);
    }

    public function decide(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:reviewed,clarification,linked,separate,flagged'],
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
            'version' => ['required', 'integer'],
            'incident_id' => ['nullable', 'exists:incidents,id'],
        ]);

        return DB::transaction(function () use ($request, $id, $validated) {
            $report = Report::lockForUpdate()->find($id);

            if (!$report) {
                return response()->json(['message' => 'Report not found.'], 404);
            }

            if ((int) $report->version !== (int) $validated['version']) {
                return response()->json([
                    'message' => 'This report has been modified by another moderator. Please reload.',
                    'current_version' => $report->version,
                ], 409);
            }

            $previousStatus = $report->review_status;

            ModerationDecision::create([
                'report_id' => $report->id,
                'moderator_id' => $request->user()->id,
                'decision' => $validated['decision'],
                'reason' => $validated['reason'],
                'previous_status' => $previousStatus,
                'new_status' => $validated['decision'],
            ]);

            $report->review_status = $validated['decision'];
            $report->version = $report->version + 1;

            if ($validated['decision'] === 'linked' && !empty($validated['incident_id'])) {
                $report->incident_id = $validated['incident_id'];
            }

            $report->save();

            AuditLog::record(
                $request->user()->id,
                'report.moderation_decision',
                'Report',
                $report->id,
                ['review_status' => $previousStatus],
                ['review_status' => $validated['decision']],
                $validated['reason']
            );

            $report->load(['category', 'community', 'moderationDecisions.moderator']);

            return response()->json([
                'message' => 'Decision recorded.',
                'report' => $report,
            ]);
        });
    }

    public function createIncident(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'min:5', 'max:255'],
            'category_id' => ['required', 'exists:categories,id'],
            'community_id' => ['required', 'exists:communities,id'],
            'location_description' => ['nullable', 'string', 'max:500'],
            'summary' => ['nullable', 'string', 'max:5000'],
            'priority' => ['nullable', 'string', 'in:low,normal,high,urgent'],
            'report_ids' => ['required', 'array', 'min:1'],
            'report_ids.*' => ['exists:reports,id'],
            'link_reason' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        return DB::transaction(function () use ($request, $validated) {
            $incident = Incident::create([
                'reference' => Incident::generateReference(),
                'title' => $validated['title'],
                'category_id' => $validated['category_id'],
                'community_id' => $validated['community_id'],
                'location_description' => $validated['location_description'] ?? null,
                'summary' => $validated['summary'] ?? null,
                'priority' => $validated['priority'] ?? 'normal',
                'created_by' => $request->user()->id,
            ]);

            $incident->setDeadlinesFromPriority();
            $incident->save();

            foreach ($validated['report_ids'] as $reportId) {
                $report = Report::lockForUpdate()->find($reportId);
                if (!$report) continue;

                IncidentReport::create([
                    'incident_id' => $incident->id,
                    'report_id' => $report->id,
                    'linked_by' => $request->user()->id,
                    'link_reason' => $validated['link_reason'],
                ]);

                $previousStatus = $report->review_status;
                $report->review_status = 'linked';
                $report->incident_id = $incident->id;
                $report->version = $report->version + 1;
                $report->save();

                ModerationDecision::create([
                    'report_id' => $report->id,
                    'moderator_id' => $request->user()->id,
                    'decision' => 'linked',
                    'reason' => $validated['link_reason'],
                    'previous_status' => $previousStatus,
                    'new_status' => 'linked',
                ]);
            }

            AuditLog::record(
                $request->user()->id,
                'incident.created',
                'Incident',
                $incident->id,
                null,
                ['report_ids' => $validated['report_ids']],
                $validated['link_reason']
            );

            $incident->load(['category', 'community', 'reports']);

            return response()->json([
                'message' => 'Incident created.',
                'incident' => $incident,
            ], 201);
        });
    }

    public function linkReport(Request $request, int $incidentId): JsonResponse
    {
        $validated = $request->validate([
            'report_id' => ['required', 'exists:reports,id'],
            'link_reason' => ['required', 'string', 'min:5', 'max:2000'],
            'report_version' => ['required', 'integer'],
        ]);

        $incident = Incident::find($incidentId);
        if (!$incident) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        return DB::transaction(function () use ($request, $incident, $validated) {
            $report = Report::lockForUpdate()->find($validated['report_id']);

            if ((int) $report->version !== (int) $validated['report_version']) {
                return response()->json([
                    'message' => 'Report has been modified. Please reload.',
                    'current_version' => $report->version,
                ], 409);
            }

            $existing = IncidentReport::where('incident_id', $incident->id)
                ->where('report_id', $report->id)
                ->where('active', true)
                ->first();

            if ($existing) {
                return response()->json(['message' => 'Report already linked to this incident.'], 422);
            }

            IncidentReport::create([
                'incident_id' => $incident->id,
                'report_id' => $report->id,
                'linked_by' => $request->user()->id,
                'link_reason' => $validated['link_reason'],
            ]);

            $previousStatus = $report->review_status;
            $report->review_status = 'linked';
            $report->incident_id = $incident->id;
            $report->version = $report->version + 1;
            $report->save();

            ModerationDecision::create([
                'report_id' => $report->id,
                'moderator_id' => $request->user()->id,
                'decision' => 'linked',
                'reason' => $validated['link_reason'],
                'previous_status' => $previousStatus,
                'new_status' => 'linked',
            ]);

            AuditLog::record(
                $request->user()->id,
                'report.linked_to_incident',
                'Report',
                $report->id,
                ['review_status' => $previousStatus],
                ['review_status' => 'linked', 'incident_id' => $incident->id],
                $validated['link_reason']
            );

            return response()->json(['message' => 'Report linked to incident.']);
        });
    }

    public function unlinkReport(Request $request, int $incidentId, int $reportId): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:5', 'max:2000'],
            'report_version' => ['required', 'integer'],
        ]);

        $incident = Incident::find($incidentId);
        if (!$incident) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        return DB::transaction(function () use ($request, $incident, $reportId, $validated) {
            $link = IncidentReport::where('incident_id', $incident->id)
                ->where('report_id', $reportId)
                ->where('active', true)
                ->first();

            if (!$link) {
                return response()->json(['message' => 'Report is not linked to this incident.'], 422);
            }

            $report = Report::lockForUpdate()->find($reportId);

            if ((int) $report->version !== (int) $validated['report_version']) {
                return response()->json([
                    'message' => 'Report has been modified. Please reload.',
                    'current_version' => $report->version,
                ], 409);
            }

            $link->update(['active' => false]);

            $previousStatus = $report->review_status;
            $report->review_status = 'reviewed';
            $report->incident_id = null;
            $report->version = $report->version + 1;
            $report->save();

            ModerationDecision::create([
                'report_id' => $report->id,
                'moderator_id' => $request->user()->id,
                'decision' => 'unlinked',
                'reason' => $validated['reason'],
                'previous_status' => $previousStatus,
                'new_status' => 'reviewed',
            ]);

            AuditLog::record(
                $request->user()->id,
                'report.unlinked_from_incident',
                'Report',
                $report->id,
                ['review_status' => $previousStatus, 'incident_id' => $incident->id],
                ['review_status' => 'reviewed', 'incident_id' => null],
                $validated['reason']
            );

            return response()->json(['message' => 'Report unlinked from incident.']);
        });
    }

    public function incidents(Request $request): JsonResponse
    {
        $query = Incident::with(['category', 'community'])
            ->withCount('reports');

        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        $incidents = $query->orderByDesc('created_at')->paginate(20);

        return response()->json($incidents);
    }

    public function showIncident(int $id): JsonResponse
    {
        $incident = Incident::with([
            'category', 'community', 'creator',
            'reports.category', 'reports.community',
        ])->find($id);

        if (!$incident) {
            return response()->json(['message' => 'Incident not found.'], 404);
        }

        return response()->json($incident);
    }

    public function requestClarification(Request $request, int $reportId): JsonResponse
    {
        $report = Report::find($reportId);
        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $validated = $request->validate([
            'message' => ['required', 'string', 'min:10', 'max:2000'],
        ]);

        $clarification = ClarificationRequest::create([
            'report_id' => $report->id,
            'requested_by' => $request->user()->id,
            'message' => $validated['message'],
        ]);

        $previousStatus = $report->review_status;
        $report->review_status = 'clarification';
        $report->version = $report->version + 1;
        $report->save();

        ModerationDecision::create([
            'report_id' => $report->id,
            'moderator_id' => $request->user()->id,
            'decision' => 'clarification',
            'reason' => $validated['message'],
            'previous_status' => $previousStatus,
            'new_status' => 'clarification',
        ]);

        AuditLog::record(
            $request->user()->id,
            'clarification.requested',
            'Report',
            $report->id,
            null,
            ['clarification_id' => $clarification->id],
            $validated['message']
        );

        return response()->json([
            'message' => 'Clarification requested.',
            'clarification' => $clarification,
        ], 201);
    }

    public function respondClarification(Request $request, int $clarificationId): JsonResponse
    {
        $clarification = ClarificationRequest::find($clarificationId);
        if (!$clarification) {
            return response()->json(['message' => 'Clarification request not found.'], 404);
        }

        $report = Report::find($clarification->report_id);
        if (!$report || $report->user_id !== $request->user()->id) {
            return response()->json(['message' => 'You can only respond to your own report clarifications.'], 403);
        }

        $validated = $request->validate([
            'response' => ['required', 'string', 'min:5', 'max:2000'],
        ]);

        $clarification->update([
            'response' => $validated['response'],
            'status' => 'responded',
            'responded_at' => now(),
        ]);

        return response()->json([
            'message' => 'Response submitted.',
            'clarification' => $clarification,
        ]);
    }

    private function textSimilarity(string $a, string $b): float
    {
        $a = mb_strtolower(trim($a));
        $b = mb_strtolower(trim($b));

        if ($a === $b) return 1.0;

        $wordsA = array_filter(explode(' ', preg_replace('/[^a-z0-9\s]/', '', $a)));
        $wordsB = array_filter(explode(' ', preg_replace('/[^a-z0-9\s]/', '', $b)));

        if (empty($wordsA) || empty($wordsB)) return 0.0;

        $common = count(array_intersect($wordsA, $wordsB));
        $total = max(count($wordsA), count($wordsB));

        return $common / $total;
    }

    private function haversineDistance(float $lat1, float $lon1, float $lat2, float $lon2): float
    {
        $R = 6371000;
        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);
        $a = sin($dLat / 2) ** 2 + cos(deg2rad($lat1)) * cos(deg2rad($lat2)) * sin($dLon / 2) ** 2;
        return $R * 2 * atan2(sqrt($a), sqrt(1 - $a));
    }
}

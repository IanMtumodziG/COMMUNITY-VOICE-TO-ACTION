<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\FeedbackRevision;
use App\Models\IncidentResolution;
use App\Models\Report;
use App\Models\ResolutionFeedback;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ResolutionFeedbackController extends Controller
{
    public function __construct(private NotificationService $notifications)
    {
    }

    public function eligibility(Request $request, int $reportId): JsonResponse
    {
        $report = Report::where('user_id', $request->user()->id)
            ->with(['category', 'community', 'incidents'])
            ->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $incident = $report->incidents->first();
        if (!$incident) {
            return response()->json([
                'eligible' => false,
                'reason' => 'Report is not linked to an incident.',
                'resolution' => null,
                'current_feedback' => null,
                'feedback_history' => [],
            ]);
        }

        $resolution = IncidentResolution::where('incident_id', $incident->id)
            ->where('visibility', 'public')
            ->orderByDesc('created_at')
            ->first();

        if (!$resolution) {
            return response()->json([
                'eligible' => false,
                'reason' => 'No institutional resolution has been recorded yet.',
                'resolution' => null,
                'current_feedback' => null,
                'feedback_history' => [],
            ]);
        }

        $currentFeedback = ResolutionFeedback::where('report_id', $reportId)
            ->where('resolution_id', $resolution->id)
            ->where('user_id', $request->user()->id)
            ->where('is_current', true)
            ->first();

        $feedbackHistory = ResolutionFeedback::where('report_id', $reportId)
            ->where('user_id', $request->user()->id)
            ->orderByDesc('created_at')
            ->get();

        return response()->json([
            'eligible' => true,
            'reason' => null,
            'resolution' => [
                'id' => $resolution->id,
                'resolution_summary' => $resolution->resolution_summary,
                'actions_taken' => $resolution->actions_taken,
                'resolution_date' => $resolution->resolution_date,
                'incident_reference' => $incident->reference,
                'incident_title' => $incident->title,
                'incident_response_status' => $incident->response_status,
            ],
            'current_feedback' => $currentFeedback,
            'feedback_history' => $feedbackHistory,
            'has_current_feedback' => $currentFeedback !== null,
        ]);
    }

    public function store(Request $request, int $reportId): JsonResponse
    {
        $validated = $request->validate([
            'resolution_id' => ['required', 'exists:incident_resolutions,id'],
            'outcome' => ['required', 'in:resolved,unresolved,partly_improved,recurring'],
            'explanation' => ['nullable', 'string', 'max:3000'],
        ]);

        $report = Report::where('user_id', $request->user()->id)
            ->with('incidents')
            ->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $incident = $report->incidents->first();
        if (!$incident) {
            return response()->json(['message' => 'Report is not linked to an incident.'], 422);
        }

        $resolution = IncidentResolution::where('id', $validated['resolution_id'])
            ->where('incident_id', $incident->id)
            ->where('visibility', 'public')
            ->first();

        if (!$resolution) {
            return response()->json(['message' => 'Resolution not found or not available.'], 422);
        }

        $existing = ResolutionFeedback::where('report_id', $reportId)
            ->where('resolution_id', $resolution->id)
            ->where('user_id', $request->user()->id)
            ->where('is_current', true)
            ->first();

        if ($existing) {
            return response()->json(['message' => 'You have already submitted feedback for this resolution. Use the revision process to update it.'], 422);
        }

        return DB::transaction(function () use ($request, $report, $incident, $resolution, $validated) {
            $reviewStatus = $validated['outcome'] === 'resolved' ? 'pending' : 'awaiting_review';

            $feedback = ResolutionFeedback::create([
                'reference' => ResolutionFeedback::generateReference(),
                'report_id' => $report->id,
                'incident_id' => $incident->id,
                'resolution_id' => $resolution->id,
                'user_id' => $request->user()->id,
                'outcome' => $validated['outcome'],
                'explanation' => $validated['explanation'] ?? null,
                'is_current' => true,
                'review_status' => $reviewStatus,
            ]);

            AuditLog::record(
                $request->user()->id,
                'feedback.submitted',
                'ResolutionFeedback',
                $feedback->id,
                null,
                ['outcome' => $validated['outcome'], 'review_status' => $reviewStatus]
            );

            $this->notifications->notifyUser(
                $request->user()->id,
                $report->id,
                $incident->id,
                'feedback.submitted'
            );

            return response()->json([
                'message' => 'Your feedback has been recorded. Thank you.',
                'feedback' => $feedback,
            ], 201);
        });
    }

    public function history(Request $request, int $reportId): JsonResponse
    {
        $report = Report::where('user_id', $request->user()->id)->find($reportId);

        if (!$report) {
            return response()->json(['message' => 'Report not found.'], 404);
        }

        $feedback = ResolutionFeedback::where('report_id', $reportId)
            ->where('user_id', $request->user()->id)
            ->with('resolution:id,resolution_summary,resolution_date')
            ->orderByDesc('created_at')
            ->get();

        return response()->json($feedback);
    }

    public function revise(Request $request, int $feedbackId): JsonResponse
    {
        $validated = $request->validate([
            'outcome' => ['required', 'in:resolved,unresolved,partly_improved,recurring'],
            'explanation' => ['nullable', 'string', 'max:3000'],
            'revision_reason' => ['nullable', 'string', 'max:1000'],
        ]);

        $previous = ResolutionFeedback::where('user_id', $request->user()->id)
            ->where('is_current', true)
            ->find($feedbackId);

        if (!$previous) {
            return response()->json(['message' => 'Feedback not found or cannot be revised.'], 404);
        }

        return DB::transaction(function () use ($request, $previous, $validated) {
            $previous->is_current = false;
            $previous->save();

            $reviewStatus = $validated['outcome'] === 'resolved' ? 'pending' : 'awaiting_review';

            $newFeedback = ResolutionFeedback::create([
                'reference' => ResolutionFeedback::generateReference(),
                'report_id' => $previous->report_id,
                'incident_id' => $previous->incident_id,
                'resolution_id' => $previous->resolution_id,
                'user_id' => $request->user()->id,
                'outcome' => $validated['outcome'],
                'explanation' => $validated['explanation'] ?? null,
                'is_current' => true,
                'review_status' => $reviewStatus,
            ]);

            $firstInChain = FeedbackRevision::where('new_feedback_id', $previous->id)
                ->value('original_feedback_id') ?? $previous->id;

            FeedbackRevision::create([
                'original_feedback_id' => $firstInChain,
                'previous_feedback_id' => $previous->id,
                'new_feedback_id' => $newFeedback->id,
                'created_by' => $request->user()->id,
                'revision_reason' => $validated['revision_reason'] ?? null,
                'created_at' => now(),
            ]);

            AuditLog::record(
                $request->user()->id,
                'feedback.revised',
                'ResolutionFeedback',
                $newFeedback->id,
                ['outcome' => $previous->outcome, 'feedback_id' => $previous->id],
                ['outcome' => $validated['outcome'], 'feedback_id' => $newFeedback->id],
                $validated['revision_reason'] ?? null
            );

            return response()->json([
                'message' => 'Your feedback has been updated.',
                'feedback' => $newFeedback,
                'previous_feedback_id' => $previous->id,
            ]);
        });
    }
}

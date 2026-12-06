<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\FeedbackReferral;
use App\Models\FeedbackReview;
use App\Models\ResolutionFeedback;
use App\Services\NotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class FeedbackModerationController extends Controller
{
    public function __construct(private NotificationService $notifications)
    {
    }

    public function stats(Request $request): JsonResponse
    {
        $base = ResolutionFeedback::where('is_current', true);

        return response()->json([
            'total' => (clone $base)->count(),
            'resolved' => (clone $base)->where('outcome', 'resolved')->count(),
            'unresolved' => (clone $base)->where('outcome', 'unresolved')->count(),
            'partly_improved' => (clone $base)->where('outcome', 'partly_improved')->count(),
            'recurring' => (clone $base)->where('outcome', 'recurring')->count(),
            'awaiting_review' => (clone $base)->where('review_status', 'awaiting_review')->count(),
            'under_review' => (clone $base)->where('review_status', 'under_review')->count(),
            'reviewed' => (clone $base)->whereIn('review_status', ['reviewed', 'closed'])->count(),
        ]);
    }

    public function queue(Request $request): JsonResponse
    {
        $query = ResolutionFeedback::where('is_current', true)
            ->with([
                'report:id,reference_number,community_id',
                'report.community:id,name',
                'incident:id,reference,title',
                'user:id,name',
            ]);

        if ($request->filled('outcome')) {
            $query->where('outcome', $request->outcome);
        }
        if ($request->filled('review_status')) {
            $query->where('review_status', $request->review_status);
        }
        if ($request->filled('community_id')) {
            $query->whereHas('report', fn ($q) => $q->where('community_id', $request->community_id));
        }
        if ($request->filled('incident_id')) {
            $query->where('incident_id', $request->incident_id);
        }
        if ($request->filled('search')) {
            $s = $request->search;
            $query->where(function ($q) use ($s) {
                $q->where('reference', 'like', "%{$s}%")
                  ->orWhereHas('report', fn ($rq) => $rq->where('reference_number', 'like', "%{$s}%"))
                  ->orWhereHas('incident', fn ($iq) => $iq->where('reference', 'like', "%{$s}%"));
            });
        }

        $feedback = $query->orderByDesc('created_at')->paginate(20);

        return response()->json($feedback);
    }

    public function show(Request $request, int $id): JsonResponse
    {
        $feedback = ResolutionFeedback::with([
            'report:id,reference_number,description,landmark,status,category_id,community_id,user_id,created_at',
            'report.category:id,name',
            'report.community:id,name,city',
            'incident:id,reference,title,status,response_status',
            'resolution:id,resolution_summary,actions_taken,resolution_date',
            'user:id,name',
            'reviews.moderator:id,name',
            'referrals.referrer:id,name',
        ])->find($id);

        if (!$feedback) {
            return response()->json(['message' => 'Feedback not found.'], 404);
        }

        $allFeedback = ResolutionFeedback::where('report_id', $feedback->report_id)
            ->where('user_id', $feedback->user_id)
            ->orderByDesc('created_at')
            ->get();

        AuditLog::record(
            $request->user()->id,
            'feedback.viewed_moderation',
            'ResolutionFeedback',
            $feedback->id
        );

        return response()->json([
            'feedback' => $feedback,
            'feedback_history' => $allFeedback,
        ]);
    }

    public function review(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:acknowledged,clarification_requested,referred,flagged,closed'],
            'notes' => ['nullable', 'string', 'max:3000'],
        ]);

        $feedback = ResolutionFeedback::where('is_current', true)->find($id);

        if (!$feedback) {
            return response()->json(['message' => 'Feedback not found.'], 404);
        }

        return DB::transaction(function () use ($request, $feedback, $validated) {
            $previousStatus = $feedback->review_status;

            $statusMap = [
                'acknowledged' => 'reviewed',
                'clarification_requested' => 'clarification_requested',
                'referred' => 'referred',
                'flagged' => 'under_review',
                'closed' => 'closed',
            ];

            $newStatus = $statusMap[$validated['decision']];

            FeedbackReview::create([
                'feedback_id' => $feedback->id,
                'moderator_id' => $request->user()->id,
                'decision' => $validated['decision'],
                'notes' => $validated['notes'] ?? null,
                'previous_review_status' => $previousStatus,
                'new_review_status' => $newStatus,
                'created_at' => now(),
            ]);

            $feedback->review_status = $newStatus;
            $feedback->save();

            AuditLog::record(
                $request->user()->id,
                'feedback.reviewed',
                'ResolutionFeedback',
                $feedback->id,
                ['review_status' => $previousStatus],
                ['review_status' => $newStatus, 'decision' => $validated['decision']],
                $validated['notes'] ?? null
            );

            $notifMap = [
                'acknowledged' => 'feedback.review_acknowledged',
                'clarification_requested' => 'feedback.clarification_requested',
                'referred' => 'feedback.referred',
            ];

            if (isset($notifMap[$validated['decision']])) {
                $this->notifications->notifyUser(
                    $feedback->user_id,
                    $feedback->report_id,
                    $feedback->incident_id,
                    $notifMap[$validated['decision']]
                );
            }

            return response()->json([
                'message' => 'Review decision recorded.',
                'feedback' => $feedback->fresh(['reviews.moderator:id,name']),
            ]);
        });
    }

    public function createReferral(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:10', 'max:3000'],
        ]);

        $feedback = ResolutionFeedback::where('is_current', true)->find($id);

        if (!$feedback) {
            return response()->json(['message' => 'Feedback not found.'], 404);
        }

        return DB::transaction(function () use ($request, $feedback, $validated) {
            $referral = FeedbackReferral::create([
                'feedback_id' => $feedback->id,
                'incident_id' => $feedback->incident_id,
                'resolution_id' => $feedback->resolution_id,
                'reason' => $validated['reason'],
                'referred_by' => $request->user()->id,
            ]);

            if ($feedback->review_status !== 'referred') {
                $previousStatus = $feedback->review_status;
                $feedback->review_status = 'referred';
                $feedback->save();

                FeedbackReview::create([
                    'feedback_id' => $feedback->id,
                    'moderator_id' => $request->user()->id,
                    'decision' => 'referred',
                    'notes' => $validated['reason'],
                    'previous_review_status' => $previousStatus,
                    'new_review_status' => 'referred',
                    'created_at' => now(),
                ]);
            }

            AuditLog::record(
                $request->user()->id,
                'feedback.referral_created',
                'FeedbackReferral',
                $referral->id,
                null,
                ['feedback_id' => $feedback->id, 'incident_id' => $feedback->incident_id],
                $validated['reason']
            );

            $this->notifications->notifyUser(
                $feedback->user_id,
                $feedback->report_id,
                $feedback->incident_id,
                'feedback.referred'
            );

            return response()->json([
                'message' => 'Referral created.',
                'referral' => $referral->load('referrer:id,name'),
            ], 201);
        });
    }

    public function referrals(Request $request): JsonResponse
    {
        $query = FeedbackReferral::with([
            'feedback:id,reference,outcome,review_status',
            'incident:id,reference,title',
            'referrer:id,name',
        ]);

        if ($request->filled('referral_status')) {
            $query->where('referral_status', $request->referral_status);
        }
        if ($request->filled('incident_id')) {
            $query->where('incident_id', $request->incident_id);
        }

        return response()->json($query->orderByDesc('created_at')->paginate(20));
    }

    public function updateReferralStatus(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'referral_status' => ['required', 'in:open,acknowledged,in_progress,resolved,closed'],
            'reason' => ['nullable', 'string', 'max:2000'],
        ]);

        $referral = FeedbackReferral::find($id);

        if (!$referral) {
            return response()->json(['message' => 'Referral not found.'], 404);
        }

        $previous = $referral->referral_status;
        $referral->referral_status = $validated['referral_status'];
        $referral->save();

        AuditLog::record(
            $request->user()->id,
            'feedback.referral_status_changed',
            'FeedbackReferral',
            $referral->id,
            ['referral_status' => $previous],
            ['referral_status' => $validated['referral_status']],
            $validated['reason'] ?? null
        );

        return response()->json([
            'message' => 'Referral status updated.',
            'referral' => $referral->fresh(['feedback:id,reference,outcome', 'referrer:id,name']),
        ]);
    }
}

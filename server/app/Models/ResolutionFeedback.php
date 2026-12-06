<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ResolutionFeedback extends Model
{
    protected $table = 'resolution_feedback';

    protected $fillable = [
        'reference',
        'report_id',
        'incident_id',
        'resolution_id',
        'user_id',
        'outcome',
        'explanation',
        'is_current',
        'review_status',
    ];

    protected $casts = [
        'is_current' => 'boolean',
    ];

    const OUTCOMES = ['resolved', 'unresolved', 'partly_improved', 'recurring'];

    const REVIEW_STATUSES = [
        'pending', 'awaiting_review', 'under_review',
        'clarification_requested', 'referred', 'reviewed', 'closed',
    ];

    public static function generateReference(): string
    {
        $year = date('Y');
        $latest = static::whereYear('created_at', $year)
            ->orderByDesc('id')
            ->value('reference');

        if ($latest && preg_match('/FBK-\d{4}-(\d{5})/', $latest, $m)) {
            $next = (int) $m[1] + 1;
        } else {
            $next = 1;
        }

        return sprintf('FBK-%s-%05d', $year, $next);
    }

    public function report(): BelongsTo
    {
        return $this->belongsTo(Report::class);
    }

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function resolution(): BelongsTo
    {
        return $this->belongsTo(IncidentResolution::class, 'resolution_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function reviews(): HasMany
    {
        return $this->hasMany(FeedbackReview::class, 'feedback_id');
    }

    public function referrals(): HasMany
    {
        return $this->hasMany(FeedbackReferral::class, 'feedback_id');
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(FeedbackRevision::class, 'original_feedback_id');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Fillable([
    'reference_number', 'user_id', 'category_id', 'community_id',
    'description', 'landmark', 'contact_info', 'guest_name', 'guest_phone',
    'status', 'idempotency_key', 'review_status', 'incident_id', 'version',
])]
class Report extends Model
{
    const STATUS_SUBMITTED = 'submitted';

    const REVIEW_PENDING = 'pending';
    const REVIEW_IN_REVIEW = 'in_review';
    const REVIEW_CLARIFICATION = 'clarification';
    const REVIEW_REVIEWED = 'reviewed';
    const REVIEW_LINKED = 'linked';
    const REVIEW_SEPARATE = 'separate';

    public static function generateReference(): string
    {
        $year = date('Y');
        $latest = static::whereYear('created_at', $year)
            ->orderByDesc('id')
            ->value('reference_number');

        if ($latest && preg_match('/CVA-\d{4}-(\d{5})/', $latest, $m)) {
            $next = (int) $m[1] + 1;
        } else {
            $next = 1;
        }

        return sprintf('CVA-%s-%05d', $year, $next);
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function community(): BelongsTo
    {
        return $this->belongsTo(Community::class);
    }

    public function location(): HasOne
    {
        return $this->hasOne(ReportLocation::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(ReportAttachment::class);
    }

    public function incidents(): BelongsToMany
    {
        return $this->belongsToMany(Incident::class, 'incident_reports')
            ->withPivot(['linked_by', 'link_reason', 'active'])
            ->withTimestamps()
            ->wherePivot('active', true);
    }

    public function moderationDecisions(): HasMany
    {
        return $this->hasMany(ModerationDecision::class);
    }

    public function clarifications(): HasMany
    {
        return $this->hasMany(ClarificationRequest::class);
    }
}

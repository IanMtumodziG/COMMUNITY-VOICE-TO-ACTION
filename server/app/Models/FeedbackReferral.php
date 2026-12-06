<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeedbackReferral extends Model
{
    protected $fillable = [
        'feedback_id',
        'incident_id',
        'resolution_id',
        'reason',
        'referred_by',
        'referral_status',
    ];

    public function feedback(): BelongsTo
    {
        return $this->belongsTo(ResolutionFeedback::class, 'feedback_id');
    }

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function resolution(): BelongsTo
    {
        return $this->belongsTo(IncidentResolution::class, 'resolution_id');
    }

    public function referrer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'referred_by');
    }
}

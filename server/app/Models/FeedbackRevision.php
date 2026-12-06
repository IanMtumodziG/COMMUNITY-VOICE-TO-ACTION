<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeedbackRevision extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'original_feedback_id',
        'previous_feedback_id',
        'new_feedback_id',
        'created_by',
        'revision_reason',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];

    public function originalFeedback(): BelongsTo
    {
        return $this->belongsTo(ResolutionFeedback::class, 'original_feedback_id');
    }

    public function previousFeedback(): BelongsTo
    {
        return $this->belongsTo(ResolutionFeedback::class, 'previous_feedback_id');
    }

    public function newFeedback(): BelongsTo
    {
        return $this->belongsTo(ResolutionFeedback::class, 'new_feedback_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}

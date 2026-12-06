<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class FeedbackReview extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'feedback_id',
        'moderator_id',
        'decision',
        'notes',
        'previous_review_status',
        'new_review_status',
        'created_at',
    ];

    protected $casts = [
        'created_at' => 'datetime',
    ];

    public function feedback(): BelongsTo
    {
        return $this->belongsTo(ResolutionFeedback::class, 'feedback_id');
    }

    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderator_id');
    }
}

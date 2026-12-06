<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentProgressUpdate extends Model
{
    protected $fillable = [
        'incident_id',
        'updated_by',
        'progress_summary',
        'work_completed',
        'challenges',
        'next_steps',
        'expected_completion_date',
        'progress_status',
        'visibility',
    ];

    protected $casts = [
        'expected_completion_date' => 'date',
    ];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }
}

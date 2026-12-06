<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentResolution extends Model
{
    protected $fillable = [
        'incident_id',
        'resolved_by',
        'resolution_summary',
        'actions_taken',
        'resolution_date',
        'supporting_notes',
        'visibility',
    ];

    protected $casts = [
        'resolution_date' => 'date',
    ];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function resolver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }
}

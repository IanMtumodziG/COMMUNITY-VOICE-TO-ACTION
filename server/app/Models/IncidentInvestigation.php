<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentInvestigation extends Model
{
    protected $fillable = [
        'incident_id',
        'investigating_officer',
        'summary',
        'findings',
        'status',
        'visibility',
        'internal_notes',
        'investigation_date',
    ];

    protected $casts = [
        'investigation_date' => 'date',
    ];

    protected $hidden = [
        'internal_notes',
    ];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function officer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'investigating_officer');
    }
}

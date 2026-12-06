<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class IncidentPlannedWork extends Model
{
    protected $table = 'incident_planned_work';

    protected $fillable = [
        'incident_id',
        'created_by',
        'work_description',
        'proposed_action',
        'responsible_officer',
        'expected_start_date',
        'expected_completion_date',
        'resources',
        'planning_notes',
        'approval_status',
        'approved_by',
        'approved_at',
        'visibility',
    ];

    protected $casts = [
        'expected_start_date' => 'date',
        'expected_completion_date' => 'date',
        'approved_at' => 'datetime',
    ];

    public function incident(): BelongsTo
    {
        return $this->belongsTo(Incident::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function responsibleOfficer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'responsible_officer');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Incident extends Model
{
    const RESPONSE_AWAITING_ACKNOWLEDGEMENT = 'awaiting_acknowledgement';
    const RESPONSE_ACKNOWLEDGED = 'acknowledged';
    const RESPONSE_ASSIGNED = 'assigned';
    const RESPONSE_UNDER_INVESTIGATION = 'under_investigation';
    const RESPONSE_PLANNING = 'planning_corrective_work';
    const RESPONSE_WORK_SCHEDULED = 'work_scheduled';
    const RESPONSE_IN_PROGRESS = 'in_progress';
    const RESPONSE_AWAITING_RESOLUTION = 'awaiting_resolution';
    const RESPONSE_RESOLVED = 'resolved';

    const PRIORITY_LOW = 'low';
    const PRIORITY_NORMAL = 'normal';
    const PRIORITY_HIGH = 'high';
    const PRIORITY_URGENT = 'urgent';

    const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

    // Hours before escalation triggers per priority
    const ESCALATION_ACKNOWLEDGEMENT_HOURS = [
        'low' => 72,
        'normal' => 48,
        'high' => 24,
        'urgent' => 4,
    ];

    const ESCALATION_RESOLUTION_HOURS = [
        'low' => 336,     // 14 days
        'normal' => 168,   // 7 days
        'high' => 72,      // 3 days
        'urgent' => 24,    // 1 day
    ];

    const VALID_TRANSITIONS = [
        'awaiting_acknowledgement' => ['acknowledged'],
        'acknowledged' => ['assigned'],
        'assigned' => ['under_investigation', 'planning_corrective_work'],
        'under_investigation' => ['planning_corrective_work', 'assigned'],
        'planning_corrective_work' => ['work_scheduled', 'under_investigation'],
        'work_scheduled' => ['in_progress', 'planning_corrective_work'],
        'in_progress' => ['awaiting_resolution', 'work_scheduled'],
        'awaiting_resolution' => ['resolved', 'in_progress'],
        'resolved' => ['assigned', 'under_investigation'],
    ];

    protected $fillable = [
        'reference',
        'title',
        'category_id',
        'community_id',
        'location_description',
        'summary',
        'status',
        'response_status',
        'priority',
        'acknowledged_by',
        'acknowledged_at',
        'assigned_to',
        'assigned_by',
        'assigned_at',
        'escalated_at',
        'escalation_reason',
        'reopened_at',
        'reopen_reason',
        'reopened_by',
        'acknowledgement_deadline',
        'resolution_deadline',
        'created_by',
        'version',
    ];

    protected function casts(): array
    {
        return [
            'acknowledged_at' => 'datetime',
            'assigned_at' => 'datetime',
            'escalated_at' => 'datetime',
            'reopened_at' => 'datetime',
            'acknowledgement_deadline' => 'datetime',
            'resolution_deadline' => 'datetime',
        ];
    }

    public function setDeadlinesFromPriority(): void
    {
        $ackHours = self::ESCALATION_ACKNOWLEDGEMENT_HOURS[$this->priority] ?? 48;
        $resHours = self::ESCALATION_RESOLUTION_HOURS[$this->priority] ?? 168;

        $this->acknowledgement_deadline = $this->created_at->addHours($ackHours);
        $this->resolution_deadline = $this->created_at->addHours($resHours);
    }

    public function isOverdueForAcknowledgement(): bool
    {
        if ($this->acknowledged_by) return false;
        if (!$this->acknowledgement_deadline) return false;
        return now()->gt($this->acknowledgement_deadline);
    }

    public function isOverdueForResolution(): bool
    {
        if ($this->response_status === 'resolved') return false;
        if (!$this->resolution_deadline) return false;
        return now()->gt($this->resolution_deadline);
    }

    public function canTransitionTo(string $newStatus): bool
    {
        $allowed = self::VALID_TRANSITIONS[$this->response_status] ?? [];
        return in_array($newStatus, $allowed);
    }

    public static function generateReference(): string
    {
        $year = date('Y');
        $latest = static::whereYear('created_at', $year)
            ->orderByDesc('id')
            ->value('reference');

        if ($latest && preg_match('/INC-\d{4}-(\d{5})/', $latest, $m)) {
            $next = (int) $m[1] + 1;
        } else {
            $next = 1;
        }

        return sprintf('INC-%s-%05d', $year, $next);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function community(): BelongsTo
    {
        return $this->belongsTo(Community::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function reports(): BelongsToMany
    {
        return $this->belongsToMany(Report::class, 'incident_reports')
            ->withPivot(['linked_by', 'link_reason', 'active'])
            ->withTimestamps()
            ->wherePivot('active', true);
    }

    public function incidentReports(): HasMany
    {
        return $this->hasMany(IncidentReport::class);
    }

    public function acknowledger(): BelongsTo
    {
        return $this->belongsTo(User::class, 'acknowledged_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function assigner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_by');
    }

    public function acknowledgements(): HasMany
    {
        return $this->hasMany(IncidentAcknowledgement::class);
    }

    public function assignments(): HasMany
    {
        return $this->hasMany(IncidentAssignment::class);
    }

    public function investigations(): HasMany
    {
        return $this->hasMany(IncidentInvestigation::class);
    }

    public function plannedWork(): HasMany
    {
        return $this->hasMany(IncidentPlannedWork::class);
    }

    public function progressUpdates(): HasMany
    {
        return $this->hasMany(IncidentProgressUpdate::class);
    }

    public function resolutions(): HasMany
    {
        return $this->hasMany(IncidentResolution::class);
    }
}

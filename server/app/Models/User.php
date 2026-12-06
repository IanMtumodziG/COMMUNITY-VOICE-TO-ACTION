<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

#[Fillable(['name', 'email', 'password', 'role', 'community_id', 'phone', 'mfa_enabled', 'mfa_code', 'mfa_code_expires_at', 'mfa_attempts'])]
#[Hidden(['password', 'remember_token', 'mfa_code', 'mfa_code_expires_at', 'mfa_attempts'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, Notifiable;

    const ROLE_RESIDENT = 'resident';
    const ROLE_MODERATOR = 'moderator';
    const ROLE_INSTITUTIONAL_STAFF = 'institutional_staff';
    const ROLE_ADMIN = 'admin';

    const ROLES = [
        self::ROLE_RESIDENT,
        self::ROLE_MODERATOR,
        self::ROLE_INSTITUTIONAL_STAFF,
        self::ROLE_ADMIN,
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'mfa_enabled' => 'boolean',
            'mfa_code_expires_at' => 'datetime',
        ];
    }

    public function community(): BelongsTo
    {
        return $this->belongsTo(Community::class);
    }

    public function reports(): HasMany
    {
        return $this->hasMany(Report::class);
    }

    public function notificationPreference(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(NotificationPreference::class);
    }

    public function isAdmin(): bool
    {
        return $this->role === self::ROLE_ADMIN;
    }

    public function isStaff(): bool
    {
        return in_array($this->role, [
            self::ROLE_MODERATOR,
            self::ROLE_INSTITUTIONAL_STAFF,
            self::ROLE_ADMIN,
        ]);
    }
}

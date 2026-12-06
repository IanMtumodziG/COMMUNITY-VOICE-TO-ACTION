<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class NotificationPreference extends Model
{
    protected $fillable = [
        'user_id',
        'in_app',
        'sms',
        'whatsapp',
    ];

    protected $casts = [
        'in_app' => 'boolean',
        'sms' => 'boolean',
        'whatsapp' => 'boolean',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public static function forUser(int $userId): self
    {
        return self::firstOrCreate(
            ['user_id' => $userId],
            [
                'in_app' => config('sms.channels.in_app', true),
                'sms' => config('sms.channels.sms', false),
                'whatsapp' => config('sms.channels.whatsapp', false),
            ]
        );
    }
}

<?php

namespace App\Services\Sms;

class SmsChannelFactory
{
    public static function make(?string $driver = null): SmsChannel
    {
        $driver ??= config('sms.driver', 'log');

        return match ($driver) {
            'africastalking' => new AfricasTalkingChannel(),
            'twilio' => new TwilioChannel(),
            default => new LogChannel(),
        };
    }
}

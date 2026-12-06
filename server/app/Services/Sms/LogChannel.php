<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Log;

class LogChannel implements SmsChannel
{
    public function send(string $to, string $message): bool
    {
        Log::channel('single')->info('[SMS → log] To: ' . $to . ' | ' . $message);
        return true;
    }

    public function sendWhatsApp(string $to, string $message): bool
    {
        Log::channel('single')->info('[WhatsApp → log] To: ' . $to . ' | ' . $message);
        return true;
    }
}

<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class AfricasTalkingChannel implements SmsChannel
{
    private string $apiKey;
    private string $username;
    private string $from;

    public function __construct()
    {
        $this->apiKey = config('sms.africastalking.api_key', '');
        $this->username = config('sms.africastalking.username', 'sandbox');
        $this->from = config('sms.from', 'CVA');
    }

    public function send(string $to, string $message): bool
    {
        $baseUrl = $this->username === 'sandbox'
            ? 'https://api.sandbox.africastalking.com'
            : 'https://api.africastalking.com';

        try {
            $response = Http::withHeaders([
                'apiKey' => $this->apiKey,
                'Accept' => 'application/json',
            ])->asForm()->post($baseUrl . '/version1/messaging', [
                'username' => $this->username,
                'to' => $to,
                'message' => $message,
                'from' => $this->from,
            ]);

            if ($response->successful()) {
                Log::info('[SMS → AT] Sent to ' . $to);
                return true;
            }

            Log::warning('[SMS → AT] Failed for ' . $to . ': ' . $response->body());
            return false;
        } catch (\Throwable $e) {
            Log::error('[SMS → AT] Exception: ' . $e->getMessage());
            return false;
        }
    }

    public function sendWhatsApp(string $to, string $message): bool
    {
        Log::info('[WhatsApp → AT] Not supported by Africa\'s Talking — falling back to SMS');
        return $this->send($to, $message);
    }
}

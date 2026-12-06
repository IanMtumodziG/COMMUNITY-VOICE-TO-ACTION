<?php

namespace App\Services\Sms;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class TwilioChannel implements SmsChannel
{
    private string $sid;
    private string $token;
    private string $from;
    private string $whatsappFrom;

    public function __construct()
    {
        $this->sid = config('sms.twilio.sid', '');
        $this->token = config('sms.twilio.token', '');
        $this->from = config('sms.twilio.from', '');
        $this->whatsappFrom = config('sms.twilio.whatsapp_from', '');
    }

    public function send(string $to, string $message): bool
    {
        return $this->sendVia($this->from, $to, $message, 'SMS');
    }

    public function sendWhatsApp(string $to, string $message): bool
    {
        $waFrom = $this->whatsappFrom ?: ('whatsapp:' . $this->from);
        $waTo = str_starts_with($to, 'whatsapp:') ? $to : ('whatsapp:' . $to);
        return $this->sendVia($waFrom, $waTo, $message, 'WhatsApp');
    }

    private function sendVia(string $from, string $to, string $message, string $label): bool
    {
        try {
            $response = Http::withBasicAuth($this->sid, $this->token)
                ->asForm()
                ->post("https://api.twilio.com/2010-04-01/Accounts/{$this->sid}/Messages.json", [
                    'From' => $from,
                    'To' => $to,
                    'Body' => $message,
                ]);

            if ($response->successful()) {
                Log::info("[{$label} → Twilio] Sent to {$to}");
                return true;
            }

            Log::warning("[{$label} → Twilio] Failed for {$to}: " . $response->body());
            return false;
        } catch (\Throwable $e) {
            Log::error("[{$label} → Twilio] Exception: " . $e->getMessage());
            return false;
        }
    }
}

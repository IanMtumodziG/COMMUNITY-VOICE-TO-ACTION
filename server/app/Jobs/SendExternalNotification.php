<?php

namespace App\Jobs;

use App\Models\NotificationDelivery;
use App\Models\NotificationPreference;
use App\Models\User;
use App\Services\Sms\SmsChannelFactory;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;

class SendExternalNotification implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public array $backoff = [30, 120, 300];

    public function __construct(
        public int $userId,
        public string $title,
        public string $message,
        public ?int $notificationId = null,
    ) {
        $this->onQueue('notifications');
    }

    public function handle(): void
    {
        $prefs = NotificationPreference::forUser($this->userId);

        if (!$prefs->sms && !$prefs->whatsapp) {
            return;
        }

        $user = User::find($this->userId);
        if (!$user || !$user->phone) {
            return;
        }

        $smsText = $this->title . "\n" . $this->message;
        $channel = SmsChannelFactory::make();

        if ($prefs->sms) {
            $success = $channel->send($user->phone, $smsText);

            NotificationDelivery::create([
                'notification_id' => $this->notificationId,
                'user_id' => $this->userId,
                'channel' => 'sms',
                'recipient' => $user->phone,
                'status' => $success ? 'delivered' : 'failed',
                'attempts' => $this->attempts(),
                'last_attempt_at' => now(),
                'error_message' => $success ? null : 'Channel returned false',
            ]);
        }

        if ($prefs->whatsapp) {
            $success = $channel->sendWhatsApp($user->phone, $smsText);

            NotificationDelivery::create([
                'notification_id' => $this->notificationId,
                'user_id' => $this->userId,
                'channel' => 'whatsapp',
                'recipient' => $user->phone,
                'status' => $success ? 'delivered' : 'failed',
                'attempts' => $this->attempts(),
                'last_attempt_at' => now(),
                'error_message' => $success ? null : 'Channel returned false',
            ]);
        }
    }

    public function failed(\Throwable $exception): void
    {
        NotificationDelivery::create([
            'notification_id' => $this->notificationId,
            'user_id' => $this->userId,
            'channel' => 'sms',
            'recipient' => '',
            'status' => 'failed',
            'attempts' => $this->attempts(),
            'last_attempt_at' => now(),
            'error_message' => $exception->getMessage(),
        ]);
    }
}

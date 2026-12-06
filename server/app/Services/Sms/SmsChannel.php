<?php

namespace App\Services\Sms;

interface SmsChannel
{
    /**
     * Send an SMS message.
     *
     * @return bool Whether the message was accepted for delivery.
     */
    public function send(string $to, string $message): bool;

    /**
     * Send a WhatsApp message (if supported by this driver).
     *
     * @return bool Whether the message was accepted for delivery.
     */
    public function sendWhatsApp(string $to, string $message): bool;
}

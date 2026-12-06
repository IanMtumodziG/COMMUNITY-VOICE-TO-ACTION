<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Default SMS Driver
    |--------------------------------------------------------------------------
    |
    | "log" for development (writes to Laravel log instead of sending).
    | "africastalking" for Africa's Talking (popular in Malawi / East Africa).
    | "twilio" for Twilio.
    |
    */

    'driver' => env('SMS_DRIVER', 'log'),

    /*
    |--------------------------------------------------------------------------
    | SMS Sender ID
    |--------------------------------------------------------------------------
    |
    | The name or number that appears as the sender. Subject to provider and
    | country rules — Malawi MNOs require pre-registered alphanumeric IDs.
    |
    */

    'from' => env('SMS_FROM', 'CVA'),

    /*
    |--------------------------------------------------------------------------
    | Driver Credentials
    |--------------------------------------------------------------------------
    */

    'africastalking' => [
        'api_key' => env('AFRICASTALKING_API_KEY'),
        'username' => env('AFRICASTALKING_USERNAME', 'sandbox'),
    ],

    'twilio' => [
        'sid' => env('TWILIO_SID'),
        'token' => env('TWILIO_AUTH_TOKEN'),
        'from' => env('TWILIO_FROM'),
        'whatsapp_from' => env('TWILIO_WHATSAPP_FROM'),
    ],

    /*
    |--------------------------------------------------------------------------
    | Notification Channel Defaults
    |--------------------------------------------------------------------------
    |
    | Which channels are enabled by default for new users.
    | Users can toggle these in their account settings.
    |
    */

    'channels' => [
        'in_app' => true,
        'sms' => env('SMS_ENABLED', false),
        'whatsapp' => env('WHATSAPP_ENABLED', false),
    ],

];

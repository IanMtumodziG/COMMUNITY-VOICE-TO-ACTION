<?php

namespace App\Http\Controllers;

use App\Models\NotificationPreference;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
            'community_id' => ['required', 'exists:communities,id'],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
            'role' => User::ROLE_RESIDENT,
            'community_id' => $validated['community_id'],
            'phone' => $validated['phone'] ?? null,
        ]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Registration successful.',
            'user' => $user->load('community'),
            'token' => $token,
        ], 201);
    }

    public function login(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (!$user || !Hash::check($validated['password'], $user->password)) {
            return response()->json([
                'message' => 'Invalid email or password.',
            ], 401);
        }

        if ($user->mfa_enabled) {
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $user->update([
                'mfa_code' => $code,
                'mfa_code_expires_at' => now()->addMinutes(10),
                'mfa_attempts' => 0,
            ]);

            Mail::raw(
                "Your CVA verification code is: {$code}\n\nThis code expires in 10 minutes. If you did not request this, ignore this email.",
                fn ($msg) => $msg->to($user->email)->subject('CVA Login Verification Code')
            );

            return response()->json([
                'message' => 'Verification code sent to your email.',
                'mfa_required' => true,
                'email' => $this->maskEmail($user->email),
            ]);
        }

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'user' => $user->load('community'),
            'token' => $token,
        ]);
    }

    public function verifyMfa(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'string', 'email'],
            'code' => ['required', 'string', 'size:6'],
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (!$user || !$user->mfa_enabled || !$user->mfa_code) {
            return response()->json(['message' => 'Invalid verification request.'], 400);
        }

        if ($user->mfa_attempts >= 5) {
            $user->update(['mfa_code' => null, 'mfa_code_expires_at' => null, 'mfa_attempts' => 0]);
            return response()->json(['message' => 'Too many attempts. Please log in again.'], 429);
        }

        if (now()->isAfter($user->mfa_code_expires_at)) {
            $user->update(['mfa_code' => null, 'mfa_code_expires_at' => null]);
            return response()->json(['message' => 'Code expired. Please log in again.'], 401);
        }

        if ($validated['code'] !== $user->mfa_code) {
            $user->increment('mfa_attempts');
            return response()->json([
                'message' => 'Invalid code. ' . (5 - $user->mfa_attempts) . ' attempts remaining.',
            ], 401);
        }

        $user->update(['mfa_code' => null, 'mfa_code_expires_at' => null, 'mfa_attempts' => 0]);

        $token = $user->createToken('auth-token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'user' => $user->load('community'),
            'token' => $token,
        ]);
    }

    public function toggleMfa(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'enabled' => ['required', 'boolean'],
            'password' => ['required', 'string'],
        ]);

        $user = $request->user();

        if (!Hash::check($validated['password'], $user->password)) {
            return response()->json(['message' => 'Password is incorrect.'], 422);
        }

        $user->update(['mfa_enabled' => $validated['enabled']]);

        return response()->json([
            'message' => $validated['enabled']
                ? 'Two-factor authentication enabled. A code will be sent to your email on each login.'
                : 'Two-factor authentication disabled.',
            'mfa_enabled' => $user->mfa_enabled,
        ]);
    }

    private function maskEmail(string $email): string
    {
        [$local, $domain] = explode('@', $email);
        $masked = substr($local, 0, 2) . str_repeat('*', max(1, strlen($local) - 2));
        return $masked . '@' . $domain;
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully.',
        ]);
    }

    public function user(Request $request): JsonResponse
    {
        return response()->json(
            $request->user()->load('community')
        );
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
        ]);

        $user = $request->user();
        $user->update($validated);

        return response()->json([
            'message' => 'Profile updated.',
            'user' => $user->load('community'),
        ]);
    }

    public function updatePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => ['required', 'string'],
            'password' => ['required', 'string', 'confirmed', Password::min(8)],
        ]);

        $user = $request->user();

        if (!Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Current password is incorrect.',
            ], 422);
        }

        $user->update(['password' => $validated['password']]);

        return response()->json([
            'message' => 'Password changed successfully.',
        ]);
    }

    public function notificationPreferences(Request $request): JsonResponse
    {
        $prefs = NotificationPreference::forUser($request->user()->id);

        return response()->json([
            'preferences' => $prefs,
            'channels_available' => [
                'in_app' => true,
                'sms' => (bool) config('sms.channels.sms'),
                'whatsapp' => (bool) config('sms.channels.whatsapp'),
            ],
        ]);
    }

    public function updateNotificationPreferences(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'in_app' => ['required', 'boolean'],
            'sms' => ['required', 'boolean'],
            'whatsapp' => ['required', 'boolean'],
        ]);

        $user = $request->user();

        if (($validated['sms'] || $validated['whatsapp']) && !$user->phone) {
            return response()->json([
                'message' => 'You need a phone number on your profile to enable SMS or WhatsApp notifications.',
            ], 422);
        }

        $prefs = NotificationPreference::forUser($user->id);
        $prefs->update($validated);

        return response()->json([
            'message' => 'Notification preferences updated.',
            'preferences' => $prefs->fresh(),
        ]);
    }
}

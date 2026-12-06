<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\ReportLocationController;
use App\Http\Controllers\ReportAttachmentController;
use App\Http\Controllers\ModerationController;
use App\Http\Controllers\InstitutionalController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\ResolutionFeedbackController;
use App\Http\Controllers\FeedbackModerationController;
use App\Http\Controllers\DashboardAnalyticsController;
use App\Http\Controllers\MapController;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

// Public routes
Route::get('/health', function () {
    try {
        DB::select('SELECT 1 AS ok');
        return response()->json([
            'status' => 'healthy',
            'database' => 'connected',
            'app' => config('app.name'),
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'status' => 'unhealthy',
            'database' => 'disconnected',
            'error' => $e->getMessage(),
        ], 503);
    }
});

Route::get('/communities', [CommunityController::class, 'index']);
Route::get('/categories', [CategoryController::class, 'index']);
Route::middleware('throttle:auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/login/verify-mfa', [AuthController::class, 'verifyMfa']);
});
Route::get('/reports/track/{reference}', [ReportController::class, 'track']);
Route::post('/reports/guest', [ReportController::class, 'storeGuest'])->middleware('throttle:guest-report');

// Protected routes (must be logged in)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'user']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::put('/user/profile', [AuthController::class, 'updateProfile']);
    Route::put('/user/password', [AuthController::class, 'updatePassword']);
    Route::get('/user/notification-preferences', [AuthController::class, 'notificationPreferences']);
    Route::put('/user/notification-preferences', [AuthController::class, 'updateNotificationPreferences']);
    Route::post('/user/mfa', [AuthController::class, 'toggleMfa']);

    // Map
    Route::get('/map/incidents', [MapController::class, 'incidents']);

    // Reports
    Route::get('/reports', [ReportController::class, 'index']);
    Route::post('/reports', [ReportController::class, 'store'])->middleware('throttle:report-submit');
    Route::get('/reports/{id}', [ReportController::class, 'show'])->whereNumber('id');

    // Report location (M03)
    Route::post('/reports/{id}/location', [ReportLocationController::class, 'store'])->whereNumber('id');
    Route::get('/reports/{id}/location', [ReportLocationController::class, 'show'])->whereNumber('id');
    Route::delete('/reports/{id}/location', [ReportLocationController::class, 'destroy'])->whereNumber('id');

    // Report attachments (M03)
    Route::get('/reports/{id}/attachments', [ReportAttachmentController::class, 'index'])->whereNumber('id');
    Route::post('/reports/{id}/attachments', [ReportAttachmentController::class, 'store'])->whereNumber('id');
    Route::get('/reports/{id}/attachments/{attachmentId}/file', [ReportAttachmentController::class, 'file'])->whereNumber(['id', 'attachmentId']);
    Route::delete('/reports/{id}/attachments/{attachmentId}', [ReportAttachmentController::class, 'destroy'])->whereNumber(['id', 'attachmentId']);

    // Resident clarification response
    Route::post('/clarifications/{id}/respond', [ModerationController::class, 'respondClarification'])->whereNumber('id');

    // Resolution feedback (M07) — resident endpoints
    Route::get('/reports/{id}/feedback-eligibility', [ResolutionFeedbackController::class, 'eligibility'])->whereNumber('id');
    Route::post('/reports/{id}/feedback', [ResolutionFeedbackController::class, 'store'])->whereNumber('id');
    Route::get('/reports/{id}/feedback', [ResolutionFeedbackController::class, 'history'])->whereNumber('id');
    Route::post('/feedback/{id}/revise', [ResolutionFeedbackController::class, 'revise'])->whereNumber('id');

    // Notifications (M06)
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::get('/notifications/unread-count', [NotificationController::class, 'unreadCount']);
    Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllRead']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markRead'])->whereNumber('id');
    Route::post('/notifications/{id}/unread', [NotificationController::class, 'markUnread'])->whereNumber('id');
    Route::get('/reports/{id}/updates', [NotificationController::class, 'reportUpdates'])->whereNumber('id');

    // Feedback moderation (moderator + admin) — M07
    Route::middleware('role:moderator,admin')->prefix('moderation/feedback')->group(function () {
        Route::get('/stats', [FeedbackModerationController::class, 'stats']);
        Route::get('/queue', [FeedbackModerationController::class, 'queue']);
        Route::get('/referrals', [FeedbackModerationController::class, 'referrals']);
        Route::get('/{id}', [FeedbackModerationController::class, 'show'])->whereNumber('id');
        Route::post('/{id}/review', [FeedbackModerationController::class, 'review'])->whereNumber('id');
        Route::post('/{id}/referral', [FeedbackModerationController::class, 'createReferral'])->whereNumber('id');
        Route::post('/referrals/{id}/status', [FeedbackModerationController::class, 'updateReferralStatus'])->whereNumber('id');
    });

    // Moderation (moderator + admin)
    Route::middleware('role:moderator,admin')->prefix('moderation')->group(function () {
        Route::post('/assisted-report', [ModerationController::class, 'assistedReport']);
        Route::get('/stats', [ModerationController::class, 'stats']);
        Route::get('/queue', [ModerationController::class, 'queue']);
        Route::get('/reports/{id}', [ModerationController::class, 'showReport'])->whereNumber('id');
        Route::get('/reports/{id}/related', [ModerationController::class, 'relatedReports'])->whereNumber('id');
        Route::post('/reports/{id}/decide', [ModerationController::class, 'decide'])->whereNumber('id');
        Route::post('/reports/{id}/clarification', [ModerationController::class, 'requestClarification'])->whereNumber('id');
        Route::get('/incidents', [ModerationController::class, 'incidents']);
        Route::post('/incidents', [ModerationController::class, 'createIncident']);
        Route::get('/incidents/{id}', [ModerationController::class, 'showIncident'])->whereNumber('id');
        Route::post('/incidents/{id}/link', [ModerationController::class, 'linkReport'])->whereNumber('id');
        Route::post('/incidents/{incidentId}/unlink/{reportId}', [ModerationController::class, 'unlinkReport'])->whereNumber(['incidentId', 'reportId']);
    });

    // Institutional response (institutional_staff + admin) — M05
    Route::middleware('role:institutional_staff,admin')->prefix('institutional')->group(function () {
        Route::get('/stats', [InstitutionalController::class, 'stats']);
        Route::get('/queue', [InstitutionalController::class, 'queue']);
        Route::get('/incidents/{id}', [InstitutionalController::class, 'show'])->whereNumber('id');
        Route::get('/incidents/{id}/history', [InstitutionalController::class, 'history'])->whereNumber('id');
        Route::get('/incidents/{id}/officers', [InstitutionalController::class, 'eligibleOfficers'])->whereNumber('id');
        Route::post('/incidents/{id}/acknowledge', [InstitutionalController::class, 'acknowledge'])->whereNumber('id');
        Route::post('/incidents/{id}/assign', [InstitutionalController::class, 'assign'])->whereNumber('id');
        Route::post('/incidents/{id}/status', [InstitutionalController::class, 'updateStatus'])->whereNumber('id');
        Route::post('/incidents/{id}/investigations', [InstitutionalController::class, 'addInvestigation'])->whereNumber('id');
        Route::post('/incidents/{id}/planned-work', [InstitutionalController::class, 'addPlannedWork'])->whereNumber('id');
        Route::post('/incidents/{id}/planned-work/{workId}/approve', [InstitutionalController::class, 'approvePlannedWork'])->whereNumber(['id', 'workId']);
        Route::post('/incidents/{id}/progress', [InstitutionalController::class, 'addProgress'])->whereNumber('id');
        Route::post('/incidents/{id}/resolve', [InstitutionalController::class, 'resolve'])->whereNumber('id');
        Route::put('/incidents/{id}/priority', [InstitutionalController::class, 'updatePriority'])->whereNumber('id');
        Route::post('/incidents/{id}/reopen', [InstitutionalController::class, 'reopen'])->whereNumber('id');
        Route::get('/incidents/{id}/feedback-referrals', [FeedbackModerationController::class, 'referrals'])->whereNumber('id');
        Route::post('/escalation-check', [InstitutionalController::class, 'escalationCheck']);
    });

    // Dashboard analytics (M08) — moderator, institutional_staff, admin
    Route::middleware('role:moderator,institutional_staff,admin')->prefix('analytics')->group(function () {
        Route::get('/summary', [DashboardAnalyticsController::class, 'summary']);
        Route::get('/performance', [DashboardAnalyticsController::class, 'performance']);
        Route::get('/delivery-stats', [DashboardAnalyticsController::class, 'deliveryStats']);
        Route::get('/audit', [DashboardAnalyticsController::class, 'audit']);
    });

    // Admin-only routes
    Route::middleware('role:admin')->prefix('admin')->group(function () {
        Route::get('/users', [AdminUserController::class, 'index']);
        Route::post('/users', [AdminUserController::class, 'store']);
        Route::put('/users/{id}', [AdminUserController::class, 'update'])->whereNumber('id');
    });
});

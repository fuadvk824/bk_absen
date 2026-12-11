<?php

use App\Http\Controllers\Api\AttendanceSyncLogController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\HomeController;
use App\Http\Controllers\Api\LeaveController;
use App\Http\Controllers\Api\LetterController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\OffdayRequestController;
use App\Http\Controllers\Api\OvertimeController;
use App\Http\Controllers\Api\WorkScheduleController;
use App\Models\AppVersion;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;

Route::get('/health', function () {
    try {
        DB::select('SELECT 1');

        return response()->json([
            'status' => 'ok',
            'database' => 'connected',
        ]);
    } catch (\Throwable $e) {
        return response()->json([
            'status' => 'error',
            'database' => 'disconnected',
        ], 503);
    }
});

Route::get('/app-version', function () {
    $version = AppVersion::latest()->first();

    return response()->json([
        'version'      => $version->version,
        'apk_url'      => $version->apk_url,
        'force_update' => $version->force_update,
        'message'      => $version->message,
    ]);
});

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/update-password', [AuthController::class, 'updatePassword']);

    Route::get('/me', [HomeController::class, 'me']);
    Route::post('/checkin', [HomeController::class, 'checkIn']);
    Route::patch('/checkout', [HomeController::class, 'checkOut']);
    Route::get('/attendance', [HomeController::class, 'attendance']);

    Route::get('/mycalendar', [WorkScheduleController::class, 'mycalendar']);

    Route::get('/myovertime', [OvertimeController::class, 'myovertime']);
    Route::post('/overtime', [OvertimeController::class, 'store']);

    Route::get('/leaves', [LeaveController::class, 'index']);
    Route::post('/leaves', [LeaveController::class, 'store']);
    Route::get('/leave-categories', [LeaveController::class, 'categories']);

    Route::get('/myletters', [LetterController::class, 'myletters']);
    Route::post('/letters/{letter}/read', [LetterController::class, 'markAsRead']);

    Route::get('/offday/schedule', [OffdayRequestController::class, 'schedule']);
    Route::post('/offday/requests', [OffdayRequestController::class, 'store']);
    Route::delete('/offday/requests/{id}', [OffdayRequestController::class, 'destroy']);
    
    Route::prefix('notifications')->group(function () {
        Route::get('/', [NotificationController::class, 'index']);
        Route::get('/unread-count', [NotificationController::class, 'unreadCount']);
        Route::patch('/read-all', [NotificationController::class, 'readAll']);
        Route::patch('/{notification}/read', [NotificationController::class, 'markAsRead']);
    });

    Route::post('/easter-egg/viewed', [AuthController::class, 'viewed']);
    Route::post('/attendance-sync-logs', [AttendanceSyncLogController::class, 'store']);
});

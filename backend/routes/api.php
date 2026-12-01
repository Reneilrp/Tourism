<?php

use App\Http\Controllers\Api\V1\ConciergeController;
use App\Http\Controllers\Api\V1\PackageController;
use App\Http\Controllers\Api\V1\PoiController;
use App\Http\Controllers\Api\V1\PrayerController;
use App\Http\Controllers\Api\V1\ReviewController;
use App\Http\Controllers\Api\V1\SyncController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Version 1 Tourist API Routes (SafarGo)
Route::prefix('v1')->group(function () {
    // Health check
    Route::get('/health', function () {
        return response()->json([
            'status' => 'healthy',
            'app' => 'SafarGo Tourism API',
            'city' => 'Zamboanga City, Philippines',
            'version' => '2.0.0',
            'regions' => ['Region IX (Zamboanga Peninsula)', 'BARMM (ZAMBASULTA)'],
            'timestamp' => now()->toISOString(),
        ]);
    });

    // Low-Bandwidth Offline Sync Bundle
    Route::get('/sync/bundle', [SyncController::class, 'bundle']);

    // POIs & Halal Places (Tourist Read-Only)
    Route::get('/pois', [PoiController::class, 'index']);
    Route::get('/pois/{id}', [PoiController::class, 'show']);

    // Place Reviews (Tourist Submission)
    Route::post('/pois/{id}/reviews', [ReviewController::class, 'store']);

    // Qibla & Prayer Services
    Route::get('/prayers/today', [PrayerController::class, 'today']);

    // Gemini AI Halal Trip Concierge
    Route::post('/concierge', [ConciergeController::class, 'plan']);

    // Tour Packages & Tourist Bookings
    Route::get('/packages', [PackageController::class, 'index']);
    Route::get('/packages/{id}', [PackageController::class, 'show']);
    Route::post('/packages/inquire', [PackageController::class, 'inquire']);
    Route::post('/packages/bookings/{reference}/pay', [PackageController::class, 'processPayment']);
    Route::get('/packages/bookings/{reference}/voucher', [PackageController::class, 'getVoucher']);
});

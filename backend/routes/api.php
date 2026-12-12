<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\OrderController;

/*
|--------------------------------------------------------------------------
| AUTHENTICATION
|--------------------------------------------------------------------------
*/

// Registrasi pelanggan
Route::post('/register', [AuthController::class, 'register']);

// Login pelanggan dan admin
Route::post('/login', [AuthController::class, 'login']);

// Route yang membutuhkan login
Route::middleware('auth:sanctum')->group(function () {

    // Logout
    Route::post('/logout', [AuthController::class, 'logout']);

    // Mendapatkan informasi user yang sedang login
    Route::get('/me', [AuthController::class, 'me']);

});

/*
|--------------------------------------------------------------------------
| CATEGORIES
|--------------------------------------------------------------------------
*/

// Menampilkan kategori produk
Route::apiResource('categories', CategoryController::class)
    ->only(['index']);

/*
|--------------------------------------------------------------------------
| PRODUCTS
|--------------------------------------------------------------------------
*/

// Mengecek ketersediaan produk
Route::get(
    '/products/{product}/availability',
    [ProductController::class, 'availability']
);

// Menampilkan dan melihat detail produk
Route::apiResource('products', ProductController::class)
    ->only(['index', 'show']);

/*
|--------------------------------------------------------------------------
| CUSTOMER ORDERS
|--------------------------------------------------------------------------
*/

// Membuat pesanan / checkout
Route::post('/orders', [OrderController::class, 'store']);

// Melacak pesanan pelanggan
Route::post('/orders/track', [OrderController::class, 'track'])
    ->middleware('throttle:10,1');

// Mengajukan pengembalian produk
Route::post('/orders/return-request', [OrderController::class, 'requestReturn'])
    ->middleware('throttle:10,1');

    // Mengajukan pengembalian lebih awal dan refund
Route::post('/orders/early-return-request', [OrderController::class, 'requestEarlyReturn'])
    ->middleware('throttle:10,1');

/*
|--------------------------------------------------------------------------
| ADMIN
|--------------------------------------------------------------------------
*/

Route::middleware(['auth:sanctum', 'admin'])->group(function () {

    // Mengelola produk
    Route::apiResource('products', ProductController::class)
        ->only(['store', 'update', 'destroy']);

    // Menampilkan semua pesanan
    Route::get('/orders', [OrderController::class, 'index']);

    // Mengubah status pesanan
    Route::patch('/orders/{id}', [OrderController::class, 'update']);

    // Menghapus pesanan
    Route::delete('/orders/{id}', [OrderController::class, 'destroy']);

    // Memeriksa kondisi produk yang dikembalikan
    Route::post(
        '/orders/{id}/return-inspection',
        [OrderController::class, 'inspectReturn']
    );

    // Mengonfirmasi pengembalian produk
    Route::patch(
        '/orders/{id}/return-confirm',
        [OrderController::class, 'confirmReturn']
    );

    // Menyelesaikan pengembalian dana secara manual
    Route::patch('/orders/{id}/refund-complete', [OrderController::class, 'completeRefund']
    );

});

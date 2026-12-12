<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Support\Carbon;
use Throwable;

class OrderController extends Controller
{
    // Menampilkan semua pesanan untuk admin
    public function index()
    {
        return response()->json(
            Order::with('items')->latest()->get()
        );
    }

    // Melacak pesanan pelanggan
    public function track(Request $request)
    {
        $data = $request->validate([
            'phone' => 'required|string|max:30',
            'order_number' => 'required|string|max:30',
        ]);

        $order = Order::with('items')
            ->where('phone', trim($data['phone']))
            ->where(
                'order_number',
                strtoupper(trim($data['order_number']))
            )
            ->first();

        if (!$order) {
            return response()->json([
                'message' => 'Pesanan tidak ditemukan. Periksa nomor WhatsApp dan nomor pesanan Anda.',
            ], 404);
        }

        return response()->json([
            'order_number' => $order->order_number,
            'customer_name' => $order->customer_name,
            'phone' => $order->phone,
            'payment_method' => $order->payment_method,
            'total' => $order->total,
            'status' => $order->status,

            'return_status' => $order->return_status,
            'return_requested_at' => $order->return_requested_at,
            'returned_at' => $order->returned_at,
            'return_condition' => $order->return_condition,
            'return_notes' => $order->return_notes,
            'return_photo' => $order->return_photo,

            // Informasi refund
            'refund_status' => $order->refund_status,
            'refund_amount' => $order->refund_amount,
            'refund_requested_at' => $order->refund_requested_at,
            'refund_paid_at' => $order->refund_paid_at,
            'refund_notes' => $order->refund_notes,
            'refund_proof' => $order->refund_proof,

            'created_at' => $order->created_at,
            'items' => $order->items,
        ]);
    }

    // Membuat pesanan baru
    public function store(Request $request)
    {
        $data = $request->validate([
            'customer_name' => 'required|string|max:255',
            'phone' => 'required|string|max:30',
            'email' => 'nullable|email|max:255',
            'address' => 'required|string',
            'payment_method' => 'required|in:Transfer Bank,Bayar di Tempat',
            'items' => 'required|string',
            'payment_proof' => 'required_if:payment_method,Transfer Bank|nullable|file|mimes:jpg,jpeg,png,pdf|max:5120',
        ]);

        $items = json_decode($data['items'], true);

        if (!is_array($items) || count($items) < 1) {
            return response()->json([
                'message' => 'Item pesanan tidak valid',
            ], 422);
        }

        foreach ($items as $item) {
            if (
                !isset(
                    $item['start_date'],
                    $item['end_date'],
                    $item['days'],
                    $item['price_per_day'],
                    $item['subtotal']
                ) ||
                (int) $item['days'] < 1 ||
                (int) $item['subtotal'] < 0
            ) {
                return response()->json([
                    'message' => 'Detail item pesanan tidak lengkap',
                ], 422);
            }
        }

        $proof = null;

        if ($request->hasFile('payment_proof')) {
            $proof = $request->file('payment_proof')
                ->store('payment-proofs', 'public');
        }

        try {
            $order = DB::transaction(function () use ($data, $items, $proof) {
                $total = 0;

                foreach ($items as $item) {
                    $total += (int) $item['subtotal'];
                }

                $order = Order::create([
                    'order_number' => 'LSK-' . strtoupper(Str::random(8)),
                    'customer_name' => $data['customer_name'],
                    'phone' => $data['phone'],
                    'email' => $data['email'] ?? null,
                    'address' => $data['address'],
                    'payment_method' => $data['payment_method'],
                    'payment_proof' => $proof,
                    'total' => $total,
                    'status' => 'Menunggu Konfirmasi',
                ]);

                foreach ($items as $item) {
                    $order->items()->create([
                        'product_id' => $item['product_id'] ?? null,
                        'product_name' => $item['product_name'] ?? 'Produk',
                        'start_date' => $item['start_date'],
                        'end_date' => $item['end_date'],
                        'days' => (int) $item['days'],
                        'price_per_day' => (int) $item['price_per_day'],
                        'subtotal' => (int) $item['subtotal'],
                    ]);
                }

                return $order;
            });

            return response()->json(
                $order->load('items'),
                201
            );
        } catch (Throwable $e) {
            if ($proof) {
                Storage::disk('public')->delete($proof);
            }

            throw $e;
        }
    }

    // Pelanggan mengajukan pengembalian normal
    public function requestReturn(Request $request)
    {
        $data = $request->validate([
            'phone' => 'required|string|max:30',
            'order_number' => 'required|string|max:30',
        ]);

        $order = Order::with('items')
            ->where('phone', trim($data['phone']))
            ->where(
                'order_number',
                strtoupper(trim($data['order_number']))
            )
            ->first();

        if (!$order) {
            return response()->json([
                'message' => 'Pesanan tidak ditemukan.',
            ], 404);
        }

        if ($order->status !== 'Sedang Disewa') {
            return response()->json([
                'message' => 'Pengembalian hanya dapat diajukan untuk pesanan yang sedang disewa.',
            ], 422);
        }

        if ($order->return_status !== 'Belum Diajukan') {
            return response()->json([
                'message' => 'Pengajuan pengembalian untuk pesanan ini sudah pernah dilakukan.',
            ], 422);
        }

        if ($order->items->isEmpty()) {
            return response()->json([
                'message' => 'Detail produk pesanan tidak ditemukan.',
            ], 422);
        }

        // Semua masa sewa harus sudah berakhir.
        $hasFutureRental = $order->items()
            ->whereDate('end_date', '>', now()->toDateString())
            ->exists();

        if ($hasFutureRental) {
            return response()->json([
                'message' => 'Masa sewa belum berakhir. Pengembalian dapat diajukan setelah tanggal akhir penyewaan.',
            ], 422);
        }

        $order->return_status = 'Pengajuan Pengembalian';
        $order->return_requested_at = now();
        $order->save();

        return response()->json([
            'message' => 'Pengajuan pengembalian berhasil dikirim. Silakan tunggu pemeriksaan admin.',
            'order' => $order->fresh()->load('items'),
        ]);
    }

    // Menghitung estimasi refund proporsional per item.
    private function calculateEarlyRefund($items, Carbon $today): array
    {
        $totalRefund = 0;
        $totalRemainingDays = 0;
        $details = [];

        foreach ($items as $item) {
            $days = max(1, (int) $item->days);
            $subtotal = max(0, (int) $item->subtotal);

            $startDate = Carbon::parse($item->start_date)
                ->startOfDay();

            // Hari pengembalian dihitung sebagai hari pemakaian.
            if ($today->lt($startDate)) {
                $usedDays = 0;
            } else {
                $usedDays = $startDate->diffInDays($today) + 1;
            }

            $usedDays = min($days, max(0, $usedDays));

            $remainingDays = max(0, $days - $usedDays);

            $itemRefund = (int) round(
                ($subtotal / $days) * $remainingDays
            );

            $totalRefund += $itemRefund;
            $totalRemainingDays += $remainingDays;

            $details[] = [
                'product_name' => $item->product_name,
                'rental_days' => $days,
                'used_days' => $usedDays,
                'remaining_days' => $remainingDays,
                'subtotal' => $subtotal,
                'estimated_refund' => $itemRefund,
            ];
        }

        return [
            'estimated_refund' => $totalRefund,
            'remaining_days' => $totalRemainingDays,
            'details' => $details,
        ];
    }

    // Pelanggan mengajukan pengembalian lebih awal.
    public function requestEarlyReturn(Request $request)
    {
        $data = $request->validate([
            'phone' => 'required|string|max:30',
            'order_number' => 'required|string|max:30',
        ]);

        $order = Order::with('items')
            ->where('phone', trim($data['phone']))
            ->where(
                'order_number',
                strtoupper(trim($data['order_number']))
            )
            ->first();

        if (!$order) {
            return response()->json([
                'message' => 'Pesanan tidak ditemukan.',
            ], 404);
        }

        if ($order->status !== 'Sedang Disewa') {
            return response()->json([
                'message' => 'Pengembalian lebih awal hanya dapat diajukan untuk pesanan yang sedang disewa.',
            ], 422);
        }

        if (
            $order->return_status !== 'Belum Diajukan' ||
            $order->refund_status !== 'Belum Diajukan'
        ) {
            return response()->json([
                'message' => 'Pengajuan pengembalian atau refund untuk pesanan ini sudah pernah dilakukan.',
            ], 422);
        }

        if ($order->items->isEmpty()) {
            return response()->json([
                'message' => 'Detail produk pesanan tidak ditemukan.',
            ], 422);
        }

        $today = Carbon::today();

        $calculation = $this->calculateEarlyRefund(
            $order->items,
            $today
        );

        if ($calculation['remaining_days'] < 1) {
            return response()->json([
                'message' => 'Tidak terdapat sisa hari sewa yang dapat dikembalikan. Silakan gunakan pengajuan pengembalian normal.',
            ], 422);
        }

        DB::transaction(function () use ($order, $calculation) {
            $lockedOrder = Order::whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if (
                $lockedOrder->status !== 'Sedang Disewa' ||
                $lockedOrder->return_status !== 'Belum Diajukan' ||
                $lockedOrder->refund_status !== 'Belum Diajukan'
            ) {
                abort(422, 'Status pesanan sudah berubah. Silakan periksa kembali pesanan Anda.');
            }

            $lockedOrder->return_status = 'Pengajuan Pengembalian';
            $lockedOrder->return_requested_at = now();

            $lockedOrder->refund_status = 'Menunggu Pemeriksaan';
            $lockedOrder->refund_amount = $calculation['estimated_refund'];
            $lockedOrder->refund_requested_at = now();

            $lockedOrder->save();
        });

        return response()->json([
            'message' => 'Pengajuan pengembalian lebih awal berhasil dikirim. Estimasi refund menunggu pemeriksaan admin.',
            'estimated_refund' => $calculation['estimated_refund'],
            'remaining_days' => $calculation['remaining_days'],
            'details' => $calculation['details'],
            'order' => $order->fresh()->load('items'),
        ]);
    }

    // Admin memulai pemeriksaan barang.
    public function inspectReturn(Request $request, $id)
    {
        $data = $request->validate([
            'return_condition' => 'required|in:Baik,Rusak Ringan,Rusak Berat,Tidak Lengkap',
            'return_notes' => 'nullable|string|max:2000',
            'return_photo' => 'nullable|image|mimes:jpg,jpeg,png|max:5120',
        ]);

        $order = Order::findOrFail($id);

        if ($order->return_status !== 'Pengajuan Pengembalian') {
            return response()->json([
                'message' => 'Pesanan belum memiliki pengajuan pengembalian yang menunggu pemeriksaan.',
            ], 422);
        }

        $photo = null;

        if ($request->hasFile('return_photo')) {
            $photo = $request->file('return_photo')
                ->store('return-photos', 'public');
        }

        $order->return_status = 'Sedang Diperiksa';
        $order->return_condition = $data['return_condition'];
        $order->return_notes = $data['return_notes'] ?? null;

        if ($photo) {
            $order->return_photo = $photo;
        }

        try {
            $order->save();
        } catch (Throwable $e) {
            if ($photo) {
                Storage::disk('public')->delete($photo);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Pemeriksaan pengembalian berhasil disimpan.',
            'order' => $order->fresh()->load('items'),
        ]);
    }

    // Admin mengonfirmasi barang sudah diterima.
    public function confirmReturn($id)
    {
        $order = Order::findOrFail($id);

        if ($order->return_status !== 'Sedang Diperiksa') {
            return response()->json([
                'message' => 'Barang harus diperiksa terlebih dahulu sebelum dikonfirmasi.',
            ], 422);
        }

        DB::transaction(function () use ($order) {
            $lockedOrder = Order::whereKey($order->id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedOrder->return_status !== 'Sedang Diperiksa') {
                abort(422, 'Status pengembalian sudah berubah.');
            }

            $lockedOrder->return_status = 'Dikembalikan';
            $lockedOrder->returned_at = now();
            $lockedOrder->status = 'Dikembalikan';

            // Hanya pesanan pengembalian lebih awal
            // yang memiliki proses refund.
            if (
                $lockedOrder->refund_status === 'Menunggu Pemeriksaan'
            ) {
                $lockedOrder->refund_status = 'Menunggu Transfer';
            }

            $lockedOrder->save();
        });

        return response()->json([
            'message' => 'Pengembalian berhasil dikonfirmasi.',
            'order' => $order->fresh()->load('items'),
        ]);
    }

    // Admin menyelesaikan refund setelah transfer manual.
    public function completeRefund(Request $request, $id)
    {
        $data = $request->validate([
            'refund_amount' => 'nullable|integer|min:0',
            'refund_notes' => 'nullable|string|max:2000',
            'refund_proof' => 'required|file|mimes:jpg,jpeg,png,pdf|max:5120',
        ]);

        $order = Order::findOrFail($id);

        if ($order->return_status !== 'Dikembalikan') {
            return response()->json([
                'message' => 'Barang harus sudah dikonfirmasi diterima sebelum refund diselesaikan.',
            ], 422);
        }

        if ($order->refund_status !== 'Menunggu Transfer') {
            return response()->json([
                'message' => 'Pesanan belum siap untuk penyelesaian refund.',
            ], 422);
        }

        $finalAmount = isset($data['refund_amount'])
            ? (int) $data['refund_amount']
            : (int) $order->refund_amount;

        if ($finalAmount > (int) $order->refund_amount) {
            return response()->json([
                'message' => 'Nominal refund akhir tidak boleh melebihi estimasi refund.',
            ], 422);
        }

        $proof = $request->file('refund_proof')
            ->store('refund-proofs', 'public');

        try {
            DB::transaction(function () use (
                $order,
                $data,
                $finalAmount,
                $proof
            ) {
                $lockedOrder = Order::whereKey($order->id)
                    ->lockForUpdate()
                    ->firstOrFail();

                if (
                    $lockedOrder->return_status !== 'Dikembalikan' ||
                    $lockedOrder->refund_status !== 'Menunggu Transfer'
                ) {
                    abort(422, 'Status refund sudah berubah.');
                }

                $lockedOrder->refund_amount = $finalAmount;
                $lockedOrder->refund_notes = $data['refund_notes'] ?? null;
                $lockedOrder->refund_proof = $proof;
                $lockedOrder->refund_paid_at = now();
                $lockedOrder->refund_status = 'Refund Selesai';

                $lockedOrder->save();
            });
        } catch (Throwable $e) {
            Storage::disk('public')->delete($proof);
            throw $e;
        }

        return response()->json([
            'message' => 'Refund berhasil dicatat sebagai selesai.',
            'order' => $order->fresh()->load('items'),
        ]);
    }

    // Mengubah status pesanan biasa.
    public function update(Request $request, $id)
    {
        $data = $request->validate([
            'status' => 'required|in:Menunggu Konfirmasi,Dikonfirmasi,Sedang Disewa,Selesai,Dibatalkan',
        ]);

        $order = Order::findOrFail($id);

        if (
            $order->return_status === 'Dikembalikan' ||
            $order->return_status === 'Sedang Diperiksa' ||
            $order->refund_status !== 'Belum Diajukan'
        ) {
            return response()->json([
                'message' => 'Status pesanan tidak dapat diubah melalui menu biasa saat proses pengembalian atau refund berlangsung.',
            ], 422);
        }

        $order->status = $data['status'];
        $order->save();

        return response()->json([
            'message' => 'Status pesanan berhasil diperbarui',
            'order' => $order->load('items'),
        ]);
    }

    // Menghapus pesanan.
    public function destroy($id)
    {
        $order = Order::findOrFail($id);

        DB::transaction(function () use ($order) {
            $order->items()->delete();
            $order->delete();
        });

        if ($order->payment_proof) {
            Storage::disk('public')->delete($order->payment_proof);
        }

        if ($order->return_photo) {
            Storage::disk('public')->delete($order->return_photo);
        }

        if ($order->refund_proof) {
            Storage::disk('public')->delete($order->refund_proof);
        }

        return response()->json([
            'message' => 'Pesanan berhasil dihapus',
        ]);
    }
}

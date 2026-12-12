<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            // Status proses pengembalian dana
            $table->string('refund_status')
                ->default('Belum Diajukan');

            // Estimasi atau nominal refund yang disetujui admin
            $table->unsignedBigInteger('refund_amount')
                ->nullable();

            // Waktu pelanggan mengajukan refund
            $table->timestamp('refund_requested_at')
                ->nullable();

            // Waktu admin menyelesaikan transfer
            $table->timestamp('refund_paid_at')
                ->nullable();

            // Catatan pemeriksaan dan transfer refund
            $table->text('refund_notes')
                ->nullable();

            // Lokasi bukti transfer pada storage
            $table->string('refund_proof')
                ->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn([
                'refund_status',
                'refund_amount',
                'refund_requested_at',
                'refund_paid_at',
                'refund_notes',
                'refund_proof',
            ]);
        });
    }
};

<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Order extends Model
{
    protected $fillable = [
        'order_number',
        'customer_name',
        'phone',
        'email',
        'address',
        'payment_method',
        'payment_proof',
        'total',
        'status',

        // Data pengembalian barang
        'return_status',
        'return_requested_at',
        'returned_at',
        'return_condition',
        'return_notes',
        'return_photo',

        // Data pengembalian dana
        'refund_status',
        'refund_amount',
        'refund_requested_at',
        'refund_paid_at',
        'refund_notes',
        'refund_proof',
    ];

    protected $casts = [
        'total' => 'integer',
        'return_requested_at' => 'datetime',
        'returned_at' => 'datetime',

        // Cast data refund
        'refund_amount' => 'integer',
        'refund_requested_at' => 'datetime',
        'refund_paid_at' => 'datetime',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(OrderItem::class);
    }
}

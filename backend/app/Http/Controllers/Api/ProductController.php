<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index()
    {
        $products = Product::with('category')
            ->latest()
            ->get();

        return response()->json($products);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'price_per_day' => 'required|numeric|min:0',
            'stock' => 'required|integer|min:0',
            'status' => [
                'sometimes',
                'required',
                Rule::in(['tersedia', 'disewa', 'maintenance']),
            ],
            'image' => 'nullable|image|max:5120',
        ]);

        if ($request->hasFile('image')) {
            $data['image'] = $request->file('image')
                ->store('products', 'public');
        }

        $data['status'] = $data['status'] ?? 'tersedia';

        $data['slug'] = Str::slug($data['name'])
            . '-' . Str::lower(Str::random(5));

        $product = Product::create($data);

        return response()->json(
            $product->load('category'),
            201
        );
    }

    public function show(Product $product)
    {
        return response()->json(
            $product->load('category')
        );
    }

    public function update(Request $request, Product $product)
    {
        $data = $request->validate([
            'category_id' => 'sometimes|required|exists:categories,id',
            'name' => 'sometimes|required|string|max:255',
            'description' => 'nullable|string',
            'price_per_day' => 'sometimes|required|numeric|min:0',
            'stock' => 'sometimes|required|integer|min:0',
            'status' => [
                'sometimes',
                'required',
                Rule::in(['tersedia', 'disewa', 'maintenance']),
            ],
            'image' => 'nullable|image|max:5120',
        ]);

        if (isset($data['name'])) {
            $data['slug'] = Str::slug($data['name'])
                . '-' . Str::lower(Str::random(5));
        }

        $oldImage = $product->image;
        $newImage = null;

        if ($request->hasFile('image')) {
            $newImage = $request->file('image')
                ->store('products', 'public');

            $data['image'] = $newImage;
        }

        try {
            $product->update($data);
        } catch (\Throwable $e) {
            if ($newImage) {
                Storage::disk('public')->delete($newImage);
            }

            throw $e;
        }

        if ($newImage && $oldImage) {
            Storage::disk('public')->delete($oldImage);
        }

        return response()->json(
            $product->fresh()->load('category')
        );
    }

    /**
     * Memeriksa ketersediaan stok berdasarkan tanggal penyewaan.
     */
    public function availability(Request $request, Product $product)
    {
        $data = $request->validate([
            'start_date' => 'required|date_format:Y-m-d|after_or_equal:today',
            'end_date' => 'required|date_format:Y-m-d|after_or_equal:start_date',
        ]);

        if ($product->status === 'maintenance') {
            return response()->json([
                'product_id' => $product->id,
                'stock' => (int) $product->stock,
                'reserved' => 0,
                'available' => 0,
                'is_available' => false,
                'message' => 'Produk sedang dalam perawatan.',
            ]);
        }

        $reserved = DB::table('order_items')
            ->join('orders', 'orders.id', '=', 'order_items.order_id')
            ->where('order_items.product_id', $product->id)
            ->whereIn('orders.status', [
                'Menunggu Konfirmasi',
                'Dikonfirmasi',
                'Sedang Disewa',
            ])
            ->whereDate(
                'order_items.start_date',
                '<=',
                $data['end_date']
            )
            ->whereDate(
                'order_items.end_date',
                '>=',
                $data['start_date']
            )
            ->count();

        $available = max(
            0,
            (int) $product->stock - $reserved
        );

        return response()->json([
            'product_id' => $product->id,
            'stock' => (int) $product->stock,
            'reserved' => $reserved,
            'available' => $available,
            'is_available' => $available > 0,
            'message' => $available > 0
                ? 'Produk tersedia pada tanggal tersebut.'
                : 'Stok produk habis pada tanggal tersebut.',
        ]);
    }

    public function destroy(Product $product)
    {
        if ($product->orderItems()->exists()) {
            return response()->json([
                'message' => 'Produk tidak dapat dihapus karena sudah digunakan dalam pesanan.',
            ], 422);
        }

        $image = $product->image;

        $product->delete();

        if ($image) {
            Storage::disk('public')->delete($image);
        }

        return response()->json([
            'message' => 'Produk berhasil dihapus.',
        ]);
    }
}

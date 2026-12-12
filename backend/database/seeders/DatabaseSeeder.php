<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            ['Kamera','canon-eos-r6-mark-ii','Canon EOS R6 Mark II','Kamera mirrorless full-frame untuk fotografi dan video profesional.',250000,3,'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900'],
            ['Kamera','sony-alpha-a7-iii','Sony Alpha A7 III','Kamera full-frame serbaguna dengan kualitas gambar tajam.',200000,3,'https://images.unsplash.com/photo-1510127034890-7e1f7a3c5b8a?w=900'],
            ['Lensa','canon-rf-50mm','Canon RF 50mm Lens','Lensa prime untuk portrait dan kebutuhan harian.',100000,4,'https://images.unsplash.com/photo-1606986628253-4a6e2b6b7f3a?w=900'],
            ['Stabilizer','dji-ronin','DJI Ronin Stabilizer','Stabilizer untuk pengambilan video yang lebih halus.',150000,2,'https://images.unsplash.com/photo-1589872307379-0ffdf9821c6b?w=900'],
            ['Lighting','studio-lighting-kit','Studio Lighting Kit','Perangkat pencahayaan untuk pemotretan studio.',120000,3,'https://images.unsplash.com/photo-1519608487953-e999c86e7455?w=900'],
            ['Aksesori','camera-tripod','Camera Tripod','Tripod kokoh untuk foto dan video yang stabil.',50000,5,'https://images.unsplash.com/photo-1519183071298-a2962be90b8e?w=900'],
        ];
        foreach (array_unique(array_column($items,0)) as $name) Category::firstOrCreate(['slug'=>Str::slug($name)],['name'=>$name]);
        foreach ($items as [$category,$slug,$name,$description,$price,$stock,$image]) {
            Product::updateOrCreate(['slug'=>$slug],[
                'category_id'=>Category::where('slug',Str::slug($category))->first()->id,
                'name'=>$name,'description'=>$description,'price_per_day'=>$price,'stock'=>$stock,'image'=>$image
            ]);
        }
    }
}

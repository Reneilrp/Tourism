<?php

namespace Database\Seeders;

use App\Models\Amenity;
use App\Models\Poi;
use Illuminate\Database\Seeder;

class InterfaithWorshipSeeder extends Seeder
{
    /**
     * Seed iconic Catholic / Christian pilgrimage shrines and interfaith heritage churches
     * in Zamboanga City so Christian pilgrims and general travelers are equally supported.
     */
    public function run(): void
    {
        $amenities = [
            'prayer_space' => Amenity::firstOrCreate(['code' => 'prayer_space'], ['label' => 'Dedicated Prayer & Reflection Area', 'icon' => 'heart']),
            'guided_tours' => Amenity::firstOrCreate(['code' => 'guided_tours'], ['label' => 'Guided Cultural Tours', 'icon' => 'mic']),
            'family_friendly' => Amenity::firstOrCreate(['code' => 'family_friendly'], ['label' => 'Family & Pilgrim Friendly', 'icon' => 'people']),
            'wheelchair_ramp' => Amenity::firstOrCreate(['code' => 'wheelchair'], ['label' => 'Wheelchair Accessible Ramps', 'icon' => 'body']),
            'parking' => Amenity::firstOrCreate(['code' => 'parking'], ['label' => 'Visitor Parking Available', 'icon' => 'car']),
        ];

        $fortPilarShrine = Poi::updateOrCreate(
            ['custom_id' => 'poi-fort-pilar-shrine'],
            [
                'name' => 'Fort Pilar Marian Shrine (Our Lady of the Pillar)',
                'slug' => 'fort-pilar-marian-shrine',
                'category' => 'church',
                'tier' => 'tier3',
                'region' => 'Region IX',
                'province' => 'Zamboanga City',
                'city_municipality' => 'Zamboanga City',
                'latitude' => 6.9026,
                'longitude' => 122.0819,
                'address' => 'Fort Pilar Esplanade, Paseo del Mar, Sta. Barbara, Zamboanga City',
                'phone' => '+63 62 991 2248',
                'cuisine' => 'Catholic Marian Shrine & Candle Prayer (Mass: 6AM, 12:15PM, 5:30PM)',
                'price_range' => 'Free',
                'operating_hours' => 'Open 24 Hours (Daily Masses 06:00 AM, 12:15 PM, 05:30 PM)',
                'image_url' => 'https://images.unsplash.com/photo-1548625149-fc4a29cf7092?auto=format&fit=crop&w=800&q=80',
                'description' => 'Zamboanga City\'s revered outdoor Roman Catholic Marian Shrine built beside the 17th-century coral-stone Fort Pilar ramparts. Pilgrims gather daily for candle lighting, Wednesday novenas, and open-air Holy Mass.',
                'popular_items' => ['Our Lady of the Pillar Open-Air Altar', 'Candle Lighting & Novena Wall', 'Daily 6:00 AM / 12:15 PM / 5:30 PM Masses'],
                'rating' => 4.95,
                'review_count' => 640,
                'is_verified' => true,
                'is_active' => true,
            ]
        );
        $fortPilarShrine->amenities()->syncWithoutDetaching([
            $amenities['prayer_space']->id,
            $amenities['family_friendly']->id,
            $amenities['wheelchair_ramp']->id,
            $amenities['guided_tours']->id,
        ]);

        $cathedral = Poi::updateOrCreate(
            ['custom_id' => 'poi-zamboanga-cathedral'],
            [
                'name' => 'Metropolitan Cathedral of the Immaculate Conception',
                'slug' => 'zamboanga-metropolitan-cathedral',
                'category' => 'church',
                'tier' => 'tier3',
                'region' => 'Region IX',
                'province' => 'Zamboanga City',
                'city_municipality' => 'Zamboanga City',
                'latitude' => 6.9062,
                'longitude' => 122.0757,
                'address' => 'La Purisima Street, Downtown, Zamboanga City',
                'phone' => '+63 62 991 1329',
                'cuisine' => 'Archdiocese Cathedral & Daily Mass (6AM, 8AM, 5:30PM)',
                'price_range' => 'Free',
                'operating_hours' => '05:30 AM - 07:30 PM (Daily & Sunday Masses)',
                'image_url' => 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=800&q=80',
                'description' => 'Seat of the Roman Catholic Archdiocese of Zamboanga in downtown La Purisima, featuring stained-glass heritage windows, a candle-shaped bell tower, and daily Eucharistic adoration.',
                'popular_items' => ['Daily Morning & Evening Mass', 'Perpetual Adoration Chapel', 'Candle Bell Tower Architecture'],
                'rating' => 4.90,
                'review_count' => 410,
                'is_verified' => true,
                'is_active' => true,
            ]
        );
        $cathedral->amenities()->syncWithoutDetaching([
            $amenities['prayer_space']->id,
            $amenities['family_friendly']->id,
            $amenities['wheelchair_ramp']->id,
            $amenities['parking']->id,
        ]);
    }
}

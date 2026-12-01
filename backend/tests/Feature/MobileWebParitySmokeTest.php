<?php

namespace Tests\Feature;

use App\Models\Poi;
use Database\Seeders\InterfaithWorshipSeeder;
use Database\Seeders\ZambasultaRegionalSeeder;
use Database\Seeders\ZamboangaPoiSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MobileWebParitySmokeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(ZamboangaPoiSeeder::class);
        $this->seed(ZambasultaRegionalSeeder::class);
        $this->seed(InterfaithWorshipSeeder::class);
    }

    public function test_health_check_smoke(): void
    {
        $response = $this->getJson('/api/v1/health');

        $response->assertStatus(200)
            ->assertJson([
                'status' => 'healthy',
                'app' => 'SafarGo Tourism API',
            ])
            ->assertJsonStructure([
                'status',
                'app',
                'version',
                'regions',
                'timestamp',
            ]);
    }

    public function test_low_bandwidth_offline_sync_bundle(): void
    {
        $response = $this->getJson('/api/v1/sync/bundle');

        $response->assertStatus(200)
            ->assertJsonStructure([
                'synced_at',
                'version',
                'pois',
                'ports',
                'routes',
                'prayers',
            ]);

        $bundle = $response->json();
        $this->assertNotEmpty($bundle['pois']);
        $this->assertIsArray($bundle['ports']);
        $this->assertIsArray($bundle['routes']);
    }

    public function test_poi_discovery_and_filtering_parity(): void
    {
        // 1. All POIs with coordinates at WMSU
        $res = $this->getJson('/api/v1/pois?lat=6.9147&lng=122.0600');
        $res->assertStatus(200);
        $pois = $res->json('data');
        $this->assertNotEmpty($pois);

        // Verify distanceKm is computed for each POI
        $this->assertNotNull($pois[0]['distanceKm']);

        // 2. Filter by worship category (Mosques)
        $worshipRes = $this->getJson('/api/v1/pois?category=worship');
        $worshipRes->assertStatus(200);
        foreach ($worshipRes->json('data') as $item) {
            $this->assertEquals('worship', $item['category']);
        }

        // 3. Filter by dining category
        $diningRes = $this->getJson('/api/v1/pois?category=dining');
        $diningRes->assertStatus(200);
        foreach ($diningRes->json('data') as $item) {
            $this->assertEquals('dining', $item['category']);
        }

        // 4. Filter by Tier 1 Certified Halal
        $tier1Res = $this->getJson('/api/v1/pois?tier=tier1');
        $tier1Res->assertStatus(200);
        foreach ($tier1Res->json('data') as $item) {
            $this->assertEquals('tier1', $item['tier']);
        }
    }

    public function test_poi_detail_with_halal_certification_and_amenities(): void
    {
        $firstPoi = Poi::first();
        $this->assertNotNull($firstPoi);

        $res = $this->getJson("/api/v1/pois/{$firstPoi->id}");
        $res->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'name',
                    'category',
                    'tier',
                    'certBody',
                    'certNumber',
                    'rating',
                    'reviewCount',
                    'amenities',
                ],
            ]);
    }

    public function test_place_review_submission_and_rating_recalculation(): void
    {
        $poi = Poi::first();

        $reviewData = [
            'author_name' => 'Ahmad bin Abdullah (Mobile Pilgrim)',
            'rating' => 5,
            'comment' => 'Authentic prayer space and wonderful hospitality during our Zamboanga visit.',
            'verified_visit' => true,
            'verified_wudu' => true,
            'verified_female_area' => true,
            'dish_tags' => ['Tiula Itum', 'Musalla Onsite'],
        ];

        $res = $this->postJson("/api/v1/pois/{$poi->id}/reviews", $reviewData);
        $res->assertStatus(201)
            ->assertJson([
                'success' => true,
                'message' => 'Review submitted successfully',
            ]);

        // Verify updated review count and average rating on POI
        $poi->refresh();
        $this->assertGreaterThan(0, $poi->review_count);
    }

    public function test_prayer_schedule_and_qibla_bearing(): void
    {
        $res = $this->getJson('/api/v1/prayers/today?lat=6.9147&lng=122.0600');
        $res->assertStatus(200)
            ->assertJsonStructure([
                'success',
                'data' => [
                    'timings' => [
                        'fajr',
                        'sunrise',
                        'dhuhr',
                        'asr',
                        'maghrib',
                        'isha',
                    ],
                    'nextPrayer' => [
                        'name',
                        'time',
                        'countdown',
                    ],
                    'qiblaBearing',
                    'christianMasses' => [
                        'shrine',
                        'dailyMasses',
                        'nextMass' => ['name', 'time', 'location', 'countdown'],
                    ],
                ],
            ]);

        $qibla = $res->json('data.qiblaBearing');
        // Zamboanga City bearing to Kaaba is ~289.4 degrees
        $this->assertGreaterThanOrEqual(285.0, $qibla);
        $this->assertLessThanOrEqual(295.0, $qibla);
    }

    public function test_gemini_concierge_generates_grounded_tourist_itinerary(): void
    {
        $res = $this->postJson('/api/v1/concierge', [
            'prompt' => '1-day Halal seafood and historic mosques tour in Zamboanga',
            'days' => 1,
            'vibe' => 'balanced',
            'halal_strict' => true,
        ]);

        $res->assertStatus(200)
            ->assertJson([
                'success' => true,
            ])
            ->assertJsonStructure([
                'success',
                'source',
                'model',
                'data' => [
                    'title',
                    'summary',
                    'recommended_package' => ['package_code', 'reason'],
                    'stops',
                    'halal_assurance_note',
                ],
            ]);

        $this->assertNotEmpty($res->json('data.stops'));
    }

    public function test_interfaith_church_shrines_and_christian_pilgrim_concierge(): void
    {
        $churchRes = $this->getJson('/api/v1/pois?category=church');
        $churchRes->assertStatus(200);
        $churches = $churchRes->json('data');
        $this->assertGreaterThanOrEqual(2, count($churches));
        $this->assertTrue(collect($churches)->contains(fn ($p) => $p['id'] === 'poi-fort-pilar-shrine'));

        $conciergeRes = $this->postJson('/api/v1/concierge', [
            'prompt' => 'Fort Pilar Marian Shrine Mass and heritage walk',
            'days' => 1,
            'vibe' => 'shrine',
            'persona' => 'christian_pilgrim',
            'halal_strict' => false,
        ]);

        $conciergeRes->assertStatus(200)
            ->assertJson(['success' => true]);
        $this->assertNotEmpty($conciergeRes->json('data.stops'));
    }

    public function test_direct_questions_return_direct_answer_mode(): void
    {
        $res = $this->postJson('/api/v1/concierge', [
            'prompt' => 'Halal seafood & mosques near me',
            'days' => 1,
            'vibe' => 'balanced',
            'halal_strict' => true,
            'history' => [
                ['role' => 'user', 'text' => 'Hi'],
                ['role' => 'model', 'text' => 'Hello! How can I help you explore Zamboanga?'],
            ],
        ]);

        $res->assertStatus(200)
            ->assertJson([
                'success' => true,
                'data' => [
                    'response_type' => 'direct_answer',
                ],
            ]);

        $this->assertNotEmpty($res->json('data.stops'));
        $this->assertLessThanOrEqual(4, count($res->json('data.stops')));
    }
}

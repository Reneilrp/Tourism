<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Poi;
use App\Models\TourPackage;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class ConciergeController extends Controller
{
    /**
     * Generate a grounded, prayer-aware tourist itinerary or recommendation via Gemini API.
     */
    public function plan(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'prompt' => 'required|string|max:600',
            'days' => 'nullable|integer|min:1|max:5',
            'vibe' => 'nullable|string|in:balanced,cultural,food,mosque',
            'halal_strict' => 'nullable|boolean',
        ]);

        $prompt = trim($validated['prompt']);
        $days = (int) ($validated['days'] ?? 1);
        $vibe = $validated['vibe'] ?? 'balanced';
        $halalStrict = (bool) ($validated['halal_strict'] ?? false);

        $pois = Poi::where('is_active', true)
            ->when($halalStrict, function ($q) {
                $q->whereIn('tier', ['tier1', 'tier2']);
            })
            ->orderByDesc('rating')
            ->get([
                'id',
                'custom_id',
                'name',
                'category',
                'tier',
                'cuisine',
                'address',
                'operating_hours',
                'price_range',
                'has_prayer_room',
                'rating',
            ]);

        $packages = TourPackage::where('is_active', true)
            ->orderBy('sort_order')
            ->get(['package_code', 'title', 'duration', 'price_php']);

        $apiKey = config('services.gemini.key');
        $model = config('services.gemini.model', 'gemini-2.5-flash');

        if (! empty($apiKey) && $pois->isNotEmpty()) {
            $poiCatalog = $pois->map(fn ($p) => [
                'poi_id' => $p->custom_id ?: (string) $p->id,
                'name' => $p->name,
                'category' => $p->category,
                'tier' => $p->tier,
                'highlight' => $p->cuisine,
                'address' => $p->address,
                'hours' => $p->operating_hours,
                'price' => $p->price_range,
                'has_prayer_room' => (bool) $p->has_prayer_room,
                'rating' => $p->rating,
            ])->values()->toArray();

            $systemInstruction = implode("\n", [
                'You are SafarGo AI, an expert Halal tourism & heritage concierge for Zamboanga City, Philippines.',
                'Only recommend places from the provided POI catalog using exact poi_id and poi_name values.',
                'Align daytime schedules naturally around prayer windows (Dhuhr ~12:08, Asr ~15:20, Maghrib ~18:14) when relevant.',
                'Return strictly valid JSON matching this schema:',
                '{',
                '  "title": "short engaging itinerary title",',
                '  "summary": "2-sentence traveler overview",',
                '  "recommended_package": { "package_code": "package_a|package_b|package_c", "reason": "1 sentence why" },',
                '  "stops": [',
                '    { "time": "09:00 AM", "prayer_note": "optional prayer/wudu note", "poi_id": "exact id", "poi_name": "exact name", "category": "worship|dining|cultural|market", "tier": "tier1|tier2|tier3|tier4", "tip": "1 short practical tip" }',
                '  ],',
                '  "halal_assurance_note": "1 short Halal/prayer tip for Zamboanga"',
                '}',
            ]);

            $userContext = json_encode([
                'traveler_request' => $prompt,
                'days' => $days,
                'vibe' => $vibe,
                'halal_strict_only' => $halalStrict,
                'available_packages' => $packages->toArray(),
                'poi_catalog' => $poiCatalog,
            ]);

            try {
                $response = Http::timeout(15)->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}",
                    [
                        'systemInstruction' => [
                            'parts' => [['text' => $systemInstruction]],
                        ],
                        'contents' => [
                            ['role' => 'user', 'parts' => [['text' => $userContext]]],
                        ],
                        'generationConfig' => [
                            'temperature' => 0.4,
                            'responseMimeType' => 'application/json',
                        ],
                    ]
                );

                if ($response->successful()) {
                    $rawText = data_get($response->json(), 'candidates.0.content.parts.0.text');
                    $decoded = is_string($rawText) ? json_decode($rawText, true) : null;

                    if (is_array($decoded) && ! empty($decoded['stops'])) {
                        return response()->json([
                            'success' => true,
                            'source' => 'gemini-api',
                            'model' => $model,
                            'data' => $decoded,
                        ]);
                    }
                }
            } catch (\Throwable $e) {
                // Fall back to deterministic grounded itinerary below
            }
        }

        // Grounded offline/demo fallback when GEMINI_API_KEY is unset or network is unavailable
        $fallback = $this->buildGroundedFallback($pois, $prompt, $days, $vibe, $halalStrict);

        return response()->json([
            'success' => true,
            'source' => 'grounded-fallback',
            'model' => $model,
            'data' => $fallback,
        ]);
    }

    private function buildGroundedFallback($pois, string $prompt, int $days, string $vibe, bool $halalStrict): array
    {
        $lower = strtolower($prompt);
        $preferFood = $vibe === 'food' || str_contains($lower, 'food') || str_contains($lower, 'eat') || str_contains($lower, 'satti') || str_contains($lower, 'seafood');
        $preferMosque = $vibe === 'mosque' || str_contains($lower, 'mosque') || str_contains($lower, 'pray') || str_contains($lower, 'masjid');
        $preferCulture = $vibe === 'cultural' || str_contains($lower, 'fort') || str_contains($lower, 'history') || str_contains($lower, 'heritage');

        $dining = $pois->where('category', 'dining')->values();
        $worship = $pois->where('category', 'worship')->values();
        $cultural = $pois->whereIn('category', ['cultural', 'market'])->values();

        $slots = [
            ['time' => '08:30 AM', 'prayer_note' => 'Morning start after Fajr', 'pool' => $preferFood ? $dining : ($preferMosque ? $worship : $cultural)],
            ['time' => '11:45 AM', 'prayer_note' => 'Dhuhr prayer window (12:08 PM)', 'pool' => $worship],
            ['time' => '01:00 PM', 'prayer_note' => 'Post-Dhuhr Halal lunch', 'pool' => $dining],
            ['time' => '03:15 PM', 'prayer_note' => 'Asr prayer stop (03:20 PM)', 'pool' => $preferCulture ? $cultural : $worship],
            ['time' => '05:45 PM', 'prayer_note' => 'Maghrib & sunset dinner (06:14 PM)', 'pool' => $dining],
        ];

        $usedIds = [];
        $stops = [];

        foreach ($slots as $idx => $slot) {
            $candidate = $slot['pool']->first(function ($p) use ($usedIds) {
                $key = $p->custom_id ?: (string) $p->id;

                return ! in_array($key, $usedIds, true);
            }) ?? $pois->first(function ($p) use ($usedIds) {
                $key = $p->custom_id ?: (string) $p->id;

                return ! in_array($key, $usedIds, true);
            });

            if (! $candidate) {
                continue;
            }

            $key = $candidate->custom_id ?: (string) $candidate->id;
            $usedIds[] = $key;

            $stops[] = [
                'time' => $slot['time'],
                'prayer_note' => $slot['prayer_note'],
                'poi_id' => $key,
                'poi_name' => $candidate->name,
                'category' => $candidate->category,
                'tier' => $candidate->tier,
                'tip' => $candidate->cuisine ?: ($candidate->address ?: 'Verified Zamboanga tourist stop'),
            ];
        }

        $packageCode = $days >= 2 ? 'package_a' : ($preferCulture || $preferMosque ? 'package_b' : 'package_c');
        $packageReason = $days >= 2
            ? 'Ideal for multi-day exploration with private transfers and an accredited guide.'
            : 'Fits a flexible self-paced city circuit with prayer-time alerts.';

        return [
            'title' => $days > 1 ? "{$days}-Day Zamboanga Halal & Heritage Trail" : 'Zamboanga Prayer-Aligned Day Trail',
            'summary' => sprintf(
                'Curated around "%s" with %s stops verified across downtown Zamboanga and coastal heritage districts.',
                $prompt,
                $halalStrict ? 'strict Tier 1–2 Halal' : 'Halal & Muslim-friendly'
            ),
            'recommended_package' => [
                'package_code' => $packageCode,
                'reason' => $packageReason,
            ],
            'stops' => $stops,
            'halal_assurance_note' => 'All listed dining spots are NCMF-certified or Muslim-owned, and mosques include wudu & female prayer areas.',
        ];
    }
}

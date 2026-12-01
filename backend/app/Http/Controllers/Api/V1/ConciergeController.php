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
            'vibe' => 'nullable|string|in:balanced,cultural,food,mosque,shrine',
            'halal_strict' => 'nullable|boolean',
            'persona' => 'nullable|string|in:halal_tourist,christian_pilgrim,foreign_tourist',
            'mode' => 'nullable|string|in:auto,direct,itinerary',
            'history' => 'nullable|array|max:8',
            'history.*.role' => 'required_with:history|string|in:user,model',
            'history.*.text' => 'required_with:history|string|max:600',
        ]);

        $prompt = trim($validated['prompt']);
        $days = (int) ($validated['days'] ?? 1);
        $vibe = $validated['vibe'] ?? 'balanced';
        $persona = $validated['persona'] ?? 'halal_tourist';
        $halalStrict = (bool) ($validated['halal_strict'] ?? false);
        $responseMode = $this->resolveResponseMode($prompt, $days, $validated['mode'] ?? 'auto');
        $history = $validated['history'] ?? [];

        $pois = Poi::where('is_active', true)
            ->when($halalStrict, function ($q) use ($persona) {
                $q->where(function ($sub) use ($persona) {
                    $sub->whereIn('tier', ['tier1', 'tier2']);
                    if ($persona === 'christian_pilgrim') {
                        $sub->orWhere('category', 'church');
                    }
                });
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

            $personaGuidance = match ($persona) {
                'christian_pilgrim' => 'The traveler is a Christian/Catholic pilgrim. Highlight Fort Pilar Marian Shrine (Our Lady of the Pillar) and Metropolitan Cathedral, aligning around Catholic Mass windows (06:00 AM, 12:15 PM, 05:30 PM) alongside Zamboanga heritage and dining.',
                'foreign_tourist' => 'The traveler is a general/international heritage explorer. Curate a balanced Zamboanga cultural, culinary, and coastal landmarks trail without assuming specific religious prayer obligations.',
                default => 'The traveler is a Muslim/Halal traveler. Align daytime schedules naturally around Islamic prayer windows (Dhuhr ~12:08, Asr ~15:20, Maghrib ~18:14) and highlight NCMF-certified/Muslim-owned dining and mosques.',
            };

            $modeInstruction = $responseMode === 'direct'
                ? implode("\n", [
                    'The traveler is asking a DIRECT QUESTION rather than requesting a full-day schedule.',
                    'Answer their specific question directly in "summary" (2-3 concrete sentences with real Zamboanga place names, dishes, hours, or prayer/Mass times).',
                    'Include ONLY the 2 to 4 most relevant places from poi_catalog in "stops". Do NOT invent a 09:00 AM–06:45 PM full-day itinerary.',
                    'For each stop, set "time" to a short contextual badge such as "Nearby Match", "Open 10 AM–10 PM", "Dhuhr ~12:08 PM", or "Mass: 12:15 PM".',
                ])
                : 'Build a time-slotted multi-stop itinerary matching the requested days and vibe, using natural local times (e.g. "09:00 AM", "12:15 PM").';

            $expectedType = $responseMode === 'direct' ? 'direct_answer' : 'itinerary';

            $systemInstruction = implode("\n", [
                'You are SafarGo AI, an expert inclusive tourism & heritage concierge for Zamboanga City, Philippines.',
                'Only recommend places from the provided POI catalog using exact poi_id and poi_name values.',
                $personaGuidance,
                $modeInstruction,
                'Return strictly valid JSON matching this schema:',
                '{',
                '  "response_type": "direct_answer|itinerary",',
                '  "title": "short engaging answer or itinerary title",',
                '  "summary": "2-sentence direct answer or overview",',
                '  "recommended_package": { "package_code": "package_a|package_b|package_c", "reason": "1 sentence why" },',
                '  "stops": [',
                '    { "time": "Nearby Match or 09:00 AM", "prayer_note": "optional prayer/mass/heritage note", "poi_id": "exact id", "poi_name": "exact name", "category": "worship|church|dining|cultural|market", "tier": "tier1|tier2|tier3|tier4", "tip": "1 short practical tip" }',
                '  ],',
                '  "halal_assurance_note": "1 short practical faith/cultural assurance tip for Zamboanga"',
                '}',
            ]);

            $userContext = json_encode([
                'traveler_request' => $prompt,
                'response_mode' => $responseMode,
                'traveler_persona' => $persona,
                'days' => $days,
                'vibe' => $vibe,
                'halal_strict_only' => $halalStrict,
                'available_packages' => $packages->toArray(),
                'poi_catalog' => $poiCatalog,
            ]);

            $contents = [];
            foreach ($history as $turn) {
                $turnText = trim((string) ($turn['text'] ?? ''));
                if ($turnText === '') {
                    continue;
                }
                $contents[] = [
                    'role' => $turn['role'] === 'model' ? 'model' : 'user',
                    'parts' => [['text' => $turnText]],
                ];
            }
            $contents[] = ['role' => 'user', 'parts' => [['text' => $userContext]]];

            try {
                $response = Http::timeout(15)->post(
                    "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent?key={$apiKey}",
                    [
                        'systemInstruction' => [
                            'parts' => [['text' => $systemInstruction]],
                        ],
                        'contents' => $contents,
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
                        $decoded['response_type'] = $decoded['response_type'] ?? $expectedType;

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
        $fallback = $this->buildGroundedFallback($pois, $prompt, $days, $vibe, $halalStrict, $persona, $responseMode);

        return response()->json([
            'success' => true,
            'source' => 'grounded-fallback',
            'model' => $model,
            'data' => $fallback,
        ]);
    }

    private function resolveResponseMode(string $prompt, int $days, string $explicitMode = 'auto'): string
    {
        if (in_array($explicitMode, ['direct', 'itinerary'], true)) {
            return $explicitMode;
        }

        if ($days > 1) {
            return 'itinerary';
        }

        $lower = strtolower($prompt);
        $itineraryKeywords = ['itinerary', 'day tour', 'day trail', '1-day', '2-day', '3-day', 'schedule', 'plan a', 'full day', 'all day'];
        foreach ($itineraryKeywords as $kw) {
            if (str_contains($lower, $kw)) {
                return 'itinerary';
            }
        }

        $directKeywords = ['near me', 'nearby', 'closest', 'nearest', 'where ', 'what time', 'what are', 'which ', 'how ', 'recommend', 'best ', 'package', '?'];
        foreach ($directKeywords as $kw) {
            if (str_contains($lower, $kw)) {
                return 'direct';
            }
        }

        return 'itinerary';
    }

    private function buildGroundedFallback($pois, string $prompt, int $days, string $vibe, bool $halalStrict, string $persona = 'halal_tourist', string $responseMode = 'itinerary'): array
    {
        $lower = strtolower($prompt);
        $preferFood = $vibe === 'food' || str_contains($lower, 'food') || str_contains($lower, 'eat') || str_contains($lower, 'satti') || str_contains($lower, 'seafood');
        $preferMosque = $vibe === 'mosque' || str_contains($lower, 'mosque') || str_contains($lower, 'masjid');
        $preferShrine = $persona === 'christian_pilgrim' || $vibe === 'shrine' || str_contains($lower, 'church') || str_contains($lower, 'cathedral') || str_contains($lower, 'mass') || str_contains($lower, 'shrine');
        $preferCulture = $vibe === 'cultural' || str_contains($lower, 'fort') || str_contains($lower, 'history') || str_contains($lower, 'heritage');

        $dining = $pois->where('category', 'dining')->values();
        $worship = $pois->where('category', 'worship')->values();
        $churches = $pois->where('category', 'church')->values();
        $cultural = $pois->whereIn('category', ['cultural', 'market'])->values();

        if (str_contains($lower, 'seafood')) {
            $dining = $dining->sortByDesc(fn ($p) => str_contains(strtolower(($p->name ?? '').' '.($p->cuisine ?? '')), 'seafood') ? 1 : 0)->values();
        } elseif (str_contains($lower, 'satti') || str_contains($lower, 'coffee')) {
            $dining = $dining->sortByDesc(fn ($p) => str_contains(strtolower(($p->name ?? '').' '.($p->cuisine ?? '')), 'satti') || str_contains(strtolower(($p->name ?? '').' '.($p->cuisine ?? '')), 'coffee') ? 1 : 0)->values();
        }

        if ($responseMode === 'direct') {
            $slots = match (true) {
                $preferFood && $preferMosque => [
                    ['time' => 'Halal Seafood', 'prayer_note' => 'Nearest Halal kitchen match', 'pool' => $dining],
                    ['time' => 'Nearby Mosque', 'prayer_note' => 'Wudu & daily prayers open', 'pool' => $worship],
                    ['time' => 'Tausug Dining', 'prayer_note' => 'NCMF-verified Halal kitchen', 'pool' => $dining],
                    ['time' => 'Historic Masjid', 'prayer_note' => 'Female prayer area available', 'pool' => $worship],
                ],
                $preferShrine => [
                    ['time' => 'Mass: 6 AM, 12:15 & 5:30 PM', 'prayer_note' => 'Catholic shrine & candle devotion', 'pool' => $churches],
                    ['time' => 'Cathedral Mass', 'prayer_note' => 'Downtown Zamboanga parish', 'pool' => $churches],
                    ['time' => 'Nearby Heritage', 'prayer_note' => 'Adjacent 17th-century landmark', 'pool' => $cultural],
                ],
                $preferMosque || str_contains($lower, 'dhuhr') || str_contains($lower, 'prayer') => [
                    ['time' => 'Dhuhr ~12:08 PM', 'prayer_note' => 'Central / accessible mosque', 'pool' => $worship],
                    ['time' => 'Asr ~03:20 PM', 'prayer_note' => 'Running wudu & female area', 'pool' => $worship],
                    ['time' => 'Heritage Masjid', 'prayer_note' => 'Open for 5 daily prayers', 'pool' => $worship],
                ],
                $preferFood => [
                    ['time' => 'Top Halal Match', 'prayer_note' => 'NCMF-certified / Muslim-owned', 'pool' => $dining],
                    ['time' => 'Local Specialty', 'prayer_note' => 'Downtown & coastal access', 'pool' => $dining],
                    ['time' => 'Nearby Musalla', 'prayer_note' => 'Closest prayer facility', 'pool' => $worship],
                ],
                default => [
                    ['time' => 'Top Match', 'prayer_note' => 'Verified Zamboanga landmark', 'pool' => $cultural->merge($churches)],
                    ['time' => 'Verified Worship', 'prayer_note' => 'Open daily for visitors', 'pool' => $worship],
                    ['time' => 'Halal Dining', 'prayer_note' => 'NCMF-certified local favorite', 'pool' => $dining],
                ],
            };
        } elseif ($persona === 'christian_pilgrim' || $preferShrine) {
            $slots = [
                ['time' => '08:00 AM', 'prayer_note' => 'Morning Mass & Heritage Start', 'pool' => $churches->isNotEmpty() ? $churches : $cultural],
                ['time' => '10:00 AM', 'prayer_note' => '17th-Century Heritage Walk', 'pool' => $cultural],
                ['time' => '12:15 PM', 'prayer_note' => 'Midday Shrine Mass & Candle Prayer', 'pool' => $churches->isNotEmpty() ? $churches : $cultural],
                ['time' => '01:30 PM', 'prayer_note' => 'Local Zamboanga Lunch', 'pool' => $dining],
                ['time' => '05:30 PM', 'prayer_note' => 'Evening Novena / Sunset Walk', 'pool' => $churches->isNotEmpty() ? $churches : $dining],
            ];
        } elseif ($persona === 'foreign_tourist') {
            $slots = [
                ['time' => '09:00 AM', 'prayer_note' => 'Morning Heritage Landmark', 'pool' => $cultural],
                ['time' => '11:00 AM', 'prayer_note' => 'Historic Coastal Architecture', 'pool' => $churches->merge($worship)],
                ['time' => '12:30 PM', 'prayer_note' => 'Zamboanga Culinary Stop', 'pool' => $dining],
                ['time' => '03:00 PM', 'prayer_note' => 'Local Craft & Souk Exploration', 'pool' => $cultural],
                ['time' => '05:45 PM', 'prayer_note' => 'Sunset Waterfront Dinner', 'pool' => $dining],
            ];
        } else {
            $slots = [
                ['time' => '08:30 AM', 'prayer_note' => 'Morning start after Fajr', 'pool' => $preferFood ? $dining : ($preferMosque ? $worship : $cultural)],
                ['time' => '11:45 AM', 'prayer_note' => 'Dhuhr prayer window (12:08 PM)', 'pool' => $worship],
                ['time' => '01:00 PM', 'prayer_note' => 'Post-Dhuhr Halal lunch', 'pool' => $dining],
                ['time' => '03:15 PM', 'prayer_note' => 'Asr prayer stop (03:20 PM)', 'pool' => $preferCulture ? $cultural : $worship],
                ['time' => '05:45 PM', 'prayer_note' => 'Maghrib & sunset dinner (06:14 PM)', 'pool' => $dining],
            ];
        }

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

        $title = match (true) {
            $responseMode === 'direct' && str_contains($lower, 'package') => 'Recommended Zamboanga Tour Packages',
            $responseMode === 'direct' => 'Nearby Verified Picks in Zamboanga',
            $days > 1 => "{$days}-Day Zamboanga Interfaith & Heritage Trail",
            $persona === 'christian_pilgrim' => 'Zamboanga Shrine & Mass Heritage Trail',
            $persona === 'foreign_tourist' => 'Zamboanga Heritage & Culinary Day Trail',
            default => 'Zamboanga Prayer-Aligned Day Trail',
        };

        $assuranceNote = match ($persona) {
            'christian_pilgrim' => 'Includes Fort Pilar Marian Shrine (daily Masses 6:00 AM, 12:15 PM, 5:30 PM) and Metropolitan Cathedral alongside Zamboanga heritage & dining.',
            'foreign_tourist' => 'Balanced cross-cultural route spanning historic Spanish-era fortresses, heritage mosques, and Zamboanga\'s signature coastal cuisine.',
            default => 'All listed dining spots are NCMF-certified or Muslim-owned, and mosques include wudu & female prayer areas.',
        };

        $topNames = collect($stops)->take(3)->pluck('poi_name')->implode(', ');
        $summary = $responseMode === 'direct'
            ? sprintf(
                'Top verified matches for "%s": %s. Open any spot on the Map for walking directions, prayer/Mass windows, and NCMF details.',
                $prompt,
                $topNames ?: 'Downtown Zamboanga highlights'
            )
            : sprintf(
                'Curated around "%s" with %s stops verified across downtown Zamboanga and coastal heritage districts.',
                $prompt,
                $persona === 'christian_pilgrim'
                    ? 'Catholic shrines, Mass windows, and heritage'
                    : ($halalStrict ? 'strict Tier 1–2 Halal' : 'inclusive heritage & local dining')
            );

        return [
            'response_type' => $responseMode === 'direct' ? 'direct_answer' : 'itinerary',
            'title' => $title,
            'summary' => $summary,
            'recommended_package' => [
                'package_code' => $packageCode,
                'reason' => $packageReason,
            ],
            'stops' => $stops,
            'halal_assurance_note' => $assuranceNote,
        ];
    }
}

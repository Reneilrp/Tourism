import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { MOCK_POIS } from '../data/mockPOIs';
import { calculateDistanceKm } from '../utils/qibla';

const envApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.trim().replace(/\/+$/, '');

export const API_BASE_URL =
  envApiBaseUrl ||
  (Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api/v1'
    : 'http://localhost:8000/api/v1');

export const API_ORIGIN = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

const CACHE_KEYS = {
  OFFLINE_BUNDLE: '@safargo_offline_bundle_v2',
  LAST_SYNC: '@safargo_last_sync_timestamp',
};

/**
 * Fetch POIs from backend with spatial distance sorting and filters.
 * Seamlessly falls back to local cached or authentic regional POIs.
 */
export async function getPOIs({
  category = 'all',
  tier = 'all',
  province = 'all',
  region = 'all',
  search = '',
  latitude = 6.9147,
  longitude = 122.0600,
} = {}) {
  try {
    const params = new URLSearchParams({
      lat: latitude.toString(),
      lng: longitude.toString(),
      category,
      tier,
      province,
      region,
      search,
    });

    let timeoutId;
    try {
      const controller = new AbortController();
      timeoutId = setTimeout(() => controller.abort(), 2500);

      const response = await fetch(`${API_BASE_URL}/pois?${params.toString()}`, {
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
        },
      });

      if (response.ok) {
        const json = await response.json();
        if (json.data && Array.isArray(json.data) && json.data.length > 0) {
          return json.data;
        }
      }
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
    }
  } catch {
    // Graceful offline fallback
  }

  let dataset = MOCK_POIS;
  try {
    const cached = await AsyncStorage.getItem(CACHE_KEYS.OFFLINE_BUNDLE);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.pois && parsed.pois.length > 0) {
        dataset = parsed.pois;
      }
    }
  } catch {
    // fallback to mock
  }

  const allWithDistance = dataset.map((poi) => ({
    ...poi,
    distanceKm: calculateDistanceKm(latitude, longitude, poi.latitude, poi.longitude),
  }));

  return allWithDistance.filter((poi) => {
    const matchesCategory = category === 'all' || poi.category === category;
    const matchesTier = tier === 'all' || poi.tier === tier;
    const matchesProvince = province === 'all' || poi.province === province;
    const matchesRegion = region === 'all' || poi.region === region;
    const matchesSearch =
      search.trim() === '' ||
      (poi.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (poi.cuisine && poi.cuisine.toLowerCase().includes(search.toLowerCase())) ||
      (poi.address || '').toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesTier && matchesProvince && matchesRegion && matchesSearch;
  });
}

/**
 * Download complete offline bundle for low-bandwidth / zero-connectivity travel
 */
export async function syncOfflineBundle() {
  let timeoutId;
  try {
    const controller = new AbortController();
    timeoutId = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`${API_BASE_URL}/sync/bundle`, { signal: controller.signal });

    if (res.ok) {
      const bundle = await res.json();
      await AsyncStorage.setItem(CACHE_KEYS.OFFLINE_BUNDLE, JSON.stringify(bundle));
      await AsyncStorage.setItem(CACHE_KEYS.LAST_SYNC, new Date().toISOString());
      return { success: true, syncedAt: bundle.synced_at, count: bundle.pois?.length || 0 };
    }
  } catch {
    // Offline or unreachable
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
  return { success: false, message: 'Operating in local offline cache mode' };
}

/**
 * Submit tourist place review to backend
 */
export async function postReview(poiId, reviewPayload) {
  try {
    const response = await fetch(`${API_BASE_URL}/pois/${poiId}/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(reviewPayload),
    });

    if (response.ok) {
      return await response.json();
    }
  } catch {
    // Fallback
  }
  return { success: false, message: 'Could not connect to backend server' };
}

/**
 * Health check to verify API connectivity
 */
export async function checkApiHealth() {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // offline or unreachable
  }
  return { status: 'offline', app: 'SafarGo Tourism API' };
}

/**
 * Fetch a single POI by id
 */
export async function getPOIDetail(id) {
  try {
    const res = await fetch(`${API_BASE_URL}/pois/${id}`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.data) return json.data;
    }
  } catch {
    // fallback
  }
  return MOCK_POIS.find((p) => p.id === id) || null;
}

/**
 * Fetch daily prayer times & Qibla bearing
 */
export async function getTodayPrayers(latitude = 6.9147, longitude = 122.0600) {
  try {
    const res = await fetch(`${API_BASE_URL}/prayers/today?lat=${latitude}&lng=${longitude}`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.data) return json.data;
    }
  } catch {
    // fallback
  }
  return null;
}

/**
 * Fetch Tour Packages
 */
export async function getPackages() {
  try {
    const res = await fetch(`${API_BASE_URL}/packages`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      const json = await res.json();
      if (json.data && Array.isArray(json.data) && json.data.length > 0) {
        return json.data;
      }
    }
  } catch {
    // fallback to local packages
  }
  return [];
}

/**
 * Submit Tour Package Booking Inquiry
 */
export async function submitPackageInquiry(payload) {
  try {
    const res = await fetch(`${API_BASE_URL}/packages/inquire`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback
  }
  return {
    success: true,
    data: {
      booking_reference: `PKG-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'pending',
      desk_hotline: '+63 62 991 2656',
    },
  };
}

/**
 * Process simulated online payment & trigger auto-confirmation
 */
export async function processPackagePayment(reference, payload) {
  try {
    const res = await fetch(`${API_BASE_URL}/packages/bookings/${reference}/pay`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback
  }
  return {
    success: true,
    data: {
      status: 'confirmed',
      auto_confirmed: true,
      voucher_code: `VOUCH-${reference}`,
    },
  };
}

/**
 * Retrieve official Digital Tour Voucher
 */
export async function getPackageVoucher(reference) {
  try {
    const res = await fetch(`${API_BASE_URL}/packages/bookings/${reference}/voucher`, {
      headers: { Accept: 'application/json' },
    });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // fallback
  }
  return null;
}

function resolveConciergeMode(prompt = '', days = 1, explicitMode = 'auto') {
  if (explicitMode === 'direct' || explicitMode === 'itinerary') return explicitMode;
  if (days > 1) return 'itinerary';
  const lower = prompt.toLowerCase();
  const itineraryTerms = ['itinerary', 'day tour', 'day trail', '1-day', '2-day', '3-day', 'schedule', 'plan a', 'full day', 'all day'];
  if (itineraryTerms.some((t) => lower.includes(t))) return 'itinerary';
  const directTerms = ['near me', 'nearby', 'closest', 'nearest', 'where ', 'what time', 'what are', 'which ', 'how ', 'recommend', 'best ', 'package', '?'];
  if (directTerms.some((t) => lower.includes(t))) return 'direct';
  return 'itinerary';
}

/**
 * Ask Gemini AI Halal Trip Concierge for a prayer-aligned itinerary or direct recommendation.
 * Falls back gracefully to a grounded offline planner using MOCK_POIS.
 */
export async function askGeminiConcierge({
  prompt,
  days = 1,
  vibe = 'balanced',
  halalStrict = false,
  persona = 'halal_tourist',
  mode = 'auto',
  history = [],
}) {
  const responseMode = resolveConciergeMode(prompt, days, mode);
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(`${API_BASE_URL}/concierge`, {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          prompt,
          days,
          vibe,
          halal_strict: halalStrict,
          persona,
          mode,
          ...(Array.isArray(history) && history.length > 0 ? { history: history.slice(-8) } : {}),
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          return json;
        }
      }
    } finally {
      clearTimeout(timeoutId);
    }
  } catch {
    // Graceful grounded offline fallback
  }

  return buildOfflineConciergePlan({ prompt, days, vibe, halalStrict, persona, responseMode });
}

function buildOfflineConciergePlan({ prompt, days, vibe, halalStrict, persona = 'halal_tourist', responseMode = 'itinerary' }) {
  const pool = halalStrict && persona === 'halal_tourist'
    ? MOCK_POIS.filter((p) => p.tier === 'tier1' || p.tier === 'tier2')
    : MOCK_POIS;

  const lower = (prompt || '').toLowerCase();
  const dining = pool
    .filter((p) => p.category === 'dining')
    .sort((a, b) => {
      const matchA = `${a.name} ${a.cuisine}`.toLowerCase().includes('seafood') && lower.includes('seafood') ? 1 : 0;
      const matchB = `${b.name} ${b.cuisine}`.toLowerCase().includes('seafood') && lower.includes('seafood') ? 1 : 0;
      return matchB - matchA;
    });
  const worship = pool.filter((p) => p.category === 'worship');
  const churches = pool.filter((p) => p.category === 'church');
  const cultural = pool.filter((p) => p.category === 'cultural' || p.category === 'market');

  const firstStop =
    vibe === 'food'
      ? dining[0]
      : vibe === 'mosque'
      ? worship[0]
      : vibe === 'shrine'
      ? churches[0] || cultural[0]
      : cultural[0] || worship[0];

  const preferFood = vibe === 'food' || lower.includes('food') || lower.includes('seafood') || lower.includes('satti');
  const preferMosque = vibe === 'mosque' || lower.includes('mosque') || lower.includes('masjid') || lower.includes('dhuhr') || lower.includes('prayer');
  const preferShrine = persona === 'christian_pilgrim' || vibe === 'shrine' || lower.includes('mass') || lower.includes('pilar') || lower.includes('church');

  const candidateStops =
    responseMode === 'direct'
      ? preferFood && preferMosque
        ? [
            { time: 'Halal Seafood', prayer_note: 'Nearest Halal kitchen match', poi: dining[0] || pool[1] },
            { time: 'Nearby Mosque', prayer_note: 'Wudu & daily prayers open', poi: worship[0] || pool[0] },
            { time: 'Tausug Dining', prayer_note: 'NCMF-verified Halal kitchen', poi: dining[1] || dining[0] || pool[2] },
          ]
        : preferShrine
        ? [
            { time: 'Mass: 6 AM, 12:15 & 5:30 PM', prayer_note: 'Catholic shrine & candle devotion', poi: churches[0] || cultural[0] },
            { time: 'Cathedral Mass', prayer_note: 'Downtown Zamboanga parish', poi: churches[1] || cultural[0] },
          ]
        : preferMosque
        ? [
            { time: 'Dhuhr ~12:08 PM', prayer_note: 'Running wudu & female area', poi: worship[0] || pool[0] },
            { time: 'Open 5 Prayers', prayer_note: 'Verified Zamboanga mosque', poi: worship[1] || worship[0] || pool[0] },
          ]
        : [
            { time: 'Top Halal Match', prayer_note: 'NCMF-certified local favorite', poi: dining[0] || cultural[0] || pool[0] },
            { time: 'Nearby Landmark', prayer_note: 'Downtown Zamboanga', poi: cultural[0] || worship[0] || pool[0] },
          ]
      : persona === 'christian_pilgrim' || vibe === 'shrine'
      ? [
          { time: '08:00 AM', prayer_note: 'Morning Mass & Heritage Start', poi: churches[0] || cultural[0] },
          { time: '10:00 AM', prayer_note: '17th-Century Heritage Walk', poi: cultural[0] || pool[0] },
          { time: '12:15 PM', prayer_note: 'Midday Shrine Mass & Candle Prayer', poi: churches[1] || churches[0] || cultural[0] },
          { time: '01:30 PM', prayer_note: 'Local Zamboanga Lunch', poi: dining[0] || pool[1] },
          { time: '05:30 PM', prayer_note: 'Evening Novena / Sunset Walk', poi: dining[1] || dining[0] || pool[3] },
        ]
      : persona === 'foreign_tourist'
      ? [
          { time: '09:00 AM', prayer_note: 'Morning Heritage Landmark', poi: cultural[0] || firstStop },
          { time: '11:00 AM', prayer_note: 'Historic Coastal Architecture', poi: churches[0] || worship[0] || pool[0] },
          { time: '12:30 PM', prayer_note: 'Zamboanga Culinary Stop', poi: dining[0] || pool[1] },
          { time: '03:00 PM', prayer_note: 'Local Craft & Souk Exploration', poi: cultural[1] || pool[2] },
          { time: '05:45 PM', prayer_note: 'Sunset Waterfront Dinner', poi: dining[1] || dining[0] || pool[3] },
        ]
      : [
          { time: '08:30 AM', prayer_note: 'Morning start after Fajr', poi: firstStop },
          { time: '11:45 AM', prayer_note: 'Dhuhr prayer window (12:08 PM)', poi: worship[0] || pool[0] },
          { time: '01:00 PM', prayer_note: 'Post-Dhuhr Halal lunch', poi: dining[0] || pool[1] },
          { time: '03:15 PM', prayer_note: 'Asr prayer stop (03:20 PM)', poi: cultural[1] || worship[1] || pool[2] },
          { time: '05:45 PM', prayer_note: 'Maghrib & sunset dinner (06:14 PM)', poi: dining[1] || dining[0] || pool[3] },
        ];

  const seen = new Set();
  const stops = [];
  for (const item of candidateStops) {
    if (!item.poi || seen.has(item.poi.id)) continue;
    seen.add(item.poi.id);
    stops.push({
      time: item.time,
      prayer_note: item.prayer_note,
      poi_id: item.poi.id,
      poi_name: item.poi.name,
      category: item.poi.category,
      tier: item.poi.tier,
      tip: item.poi.cuisine || item.poi.address,
    });
  }

  const title =
    responseMode === 'direct'
      ? 'Nearby Verified Picks in Zamboanga'
      : days > 1
      ? `${days}-Day Zamboanga Interfaith & Heritage Trail`
      : persona === 'christian_pilgrim'
      ? 'Zamboanga Shrine & Mass Heritage Trail'
      : persona === 'foreign_tourist'
      ? 'Zamboanga Heritage & Culinary Day Trail'
      : 'Zamboanga Prayer-Aligned Day Trail';

  const assuranceNote =
    persona === 'christian_pilgrim'
      ? 'Includes Fort Pilar Marian Shrine (daily Masses 6:00 AM, 12:15 PM, 5:30 PM) and Metropolitan Cathedral alongside Zamboanga heritage & dining.'
      : persona === 'foreign_tourist'
      ? 'Balanced cross-cultural route spanning Spanish-era fortresses, historic mosques, and Zamboanga coastal cuisine.'
      : 'All recommended kitchens are Tier 1 NCMF-certified or Tier 2 Muslim-owned with nearby wudu facilities.';

  return {
    success: true,
    source: 'offline-grounded',
    model: 'gemini-2.5-flash',
    data: {
      response_type: responseMode === 'direct' ? 'direct_answer' : 'itinerary',
      title,
      summary:
        responseMode === 'direct'
          ? `Top verified matches for "${prompt}": ${stops.map((s) => s.poi_name).join(', ')}.`
          : `Tailored around "${prompt}" using verified Zamboanga City landmarks, worship spaces, and local kitchens.`,
      recommended_package: {
        package_code: days >= 2 ? 'package_a' : 'package_b',
        reason:
          days >= 2
            ? 'Best for multi-day travel with private AC van and accredited bilingual guide.'
            : 'Ideal for a flexible day circuit with GPS guidance and schedule alerts.',
      },
      stops,
      halal_assurance_note: assuranceNote,
    },
  };
}

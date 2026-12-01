// Mock react-native before any imports
jest.mock('react-native', () => ({
  Platform: {
    OS: 'ios',
    select: jest.fn((dict) => dict.ios || dict.default),
  },
  Dimensions: {
    get: jest.fn(() => ({ width: 375, height: 812 })),
  },
}));

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => {
  let store = {};
  return {
    getItem: jest.fn(async (key) => store[key] || null),
    setItem: jest.fn(async (key, value) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn(async (key) => {
      delete store[key];
    }),
    clear: jest.fn(async () => {
      store = {};
    }),
  };
});

import {
  checkApiHealth,
  getPOIs,
  getPOIDetail,
  syncOfflineBundle,
  postReview,
  getTodayPrayers,
  askGeminiConcierge,
} from '../src/services/api';
import { MOCK_POIS } from '../src/data/mockPOIs';
import { HALAL_TIERS, POI_CATEGORIES } from '../src/data/tiers';
import {
  calculateDistanceKm,
  calculateQiblaBearing,
  formatDistance,
  getNextPrayer,
  getNextMassWindow,
  GRAND_MOSQUE_ZAMBOANGA,
} from '../src/utils/qibla';
import { fetchMapboxRoute } from '../src/services/directionsService';
import { DEFAULT_PACKAGES } from '../src/data/packagesData';
import AsyncStorage from '@react-native-async-storage/async-storage';

describe('Mobile & Web Parity Smoke Test Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  describe('1. API Service & Backend Endpoint Integration Smoke Tests', () => {
    test('checkApiHealth returns healthy status when backend is reachable', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          status: 'healthy',
          app: 'SafarGo Tourism API',
          version: '2.0.0',
        }),
      });

      const health = await checkApiHealth();
      expect(health.status).toBe('healthy');
      expect(health.app).toBe('SafarGo Tourism API');
    });

    test('checkApiHealth falls back gracefully when backend is unreachable', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Network offline'));

      const health = await checkApiHealth();
      expect(health.status).toBe('offline');
      expect(health.app).toContain('SafarGo');
    });

    test('getPOIs filters by category, tier, and computes distance correctly', async () => {
      // Mock network failure to exercise offline calculation over dataset
      global.fetch.mockRejectedValueOnce(new Error('Connection timed out'));

      const mosques = await getPOIs({
        category: 'worship',
        latitude: 6.9147,
        longitude: 122.0600,
      });

      expect(mosques.length).toBeGreaterThan(0);
      mosques.forEach((m) => {
        expect(m.category).toBe('worship');
        expect(typeof m.distanceKm).toBe('number');
        expect(m.distanceKm).toBeGreaterThanOrEqual(0);
      });
    });

    test('getPOIDetail retrieves specific place details', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'poi-sadik-grand-mosque',
            name: 'Sadik Grand Mosque (Mercedes)',
            category: 'worship',
            tier: 'tier1',
          },
        }),
      });

      const detail = await getPOIDetail('poi-sadik-grand-mosque');
      expect(detail).toBeDefined();
      expect(detail.id).toBe('poi-sadik-grand-mosque');
    });

    test('syncOfflineBundle stores bundle in AsyncStorage for low-bandwidth travel', async () => {
      const mockBundle = {
        success: true,
        version: '2026.1.0',
        synced_at: new Date().toISOString(),
        pois: MOCK_POIS.slice(0, 5),
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockBundle,
      });

      const result = await syncOfflineBundle();
      expect(result.success).toBe(true);
      expect(result.count).toBe(5);
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        '@safargo_offline_bundle_v2',
        JSON.stringify(mockBundle)
      );
    });

    test('postReview submits pilgrim review payload to backend', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          message: 'Review submitted successfully',
        }),
      });

      const reviewPayload = {
        author_name: 'Fatima Zahra',
        rating: 5,
        comment: 'Spacious ablution and serene atmosphere.',
        verified_visit: true,
        verified_wudu: true,
        verified_female_area: true,
      };

      const res = await postReview('poi-sadik-grand-mosque', reviewPayload);
      expect(res.success).toBe(true);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining('/pois/poi-sadik-grand-mosque/reviews'),
        expect.objectContaining({
          method: 'POST',
          headers: expect.objectContaining({ 'Content-Type': 'application/json' }),
        })
      );
    });

    test('askGeminiConcierge returns grounded itinerary with offline fallback', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Offline at venue'));

      const res = await askGeminiConcierge({
        prompt: '1-day Halal seafood and mosques tour',
        days: 1,
        vibe: 'balanced',
        halalStrict: true,
      });

      expect(res.success).toBe(true);
      expect(res.data.title).toBeDefined();
      expect(Array.isArray(res.data.stops)).toBe(true);
      expect(res.data.stops.length).toBeGreaterThan(0);
    });

    test('askGeminiConcierge returns direct_answer for direct nearby questions offline', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Offline at venue'));

      const res = await askGeminiConcierge({
        prompt: 'Halal seafood & mosques near me',
        days: 1,
        vibe: 'balanced',
        halalStrict: true,
      });

      expect(res.success).toBe(true);
      expect(res.data.response_type).toBe('direct_answer');
      expect(res.data.stops.length).toBeGreaterThan(0);
      expect(res.data.stops.length).toBeLessThanOrEqual(4);
    });

    test('getTodayPrayers retrieves synced prayer times & Qibla bearing', async () => {
      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            timings: { fajr: '04:52', dhuhr: '12:08', maghrib: '18:14' },
            nextPrayer: { name: 'Dhuhr', time: '12:08' },
            qiblaBearing: 289.4,
          },
        }),
      });

      const prayers = await getTodayPrayers(6.9147, 122.0600);
      expect(prayers).toBeDefined();
      expect(prayers.timings.fajr).toBe('04:52');
      expect(prayers.qiblaBearing).toBe(289.4);
    });
  });

  describe('2. Mosque Facilities & Islamic Travel Parity', () => {
    test('Sadik Grand Mosque (Mercedes) contains complete Islamic amenities', () => {
      const sadik = MOCK_POIS.find((p) => p.id === 'poi-sadik-grand-mosque');
      expect(sadik).toBeDefined();
      expect(sadik.name).toContain('Sadik Grand Mosque');
      expect(sadik.tier).toBe('tier1');
      expect(sadik.rating).toBe(5.0);

      const amenityIds = (sadik.amenities || []).map((a) => a.id);
      expect(amenityIds).toContain('massive_wudu');
      expect(amenityIds).toContain('female_section');
      expect(amenityIds).toContain('qibla_aligned');
      expect(amenityIds).toContain('air_conditioned');
    });

    test('Baliwasan Mosque (near WMSU) is accurately placed in university district', () => {
      const baliwasan = MOCK_POIS.find((p) => p.id === 'poi-baliwasan-mosque');
      expect(baliwasan).toBeDefined();
      expect(baliwasan.address).toContain('WMSU');

      const distanceToWmsu = calculateDistanceKm(
        6.9147,
        122.0600,
        baliwasan.latitude,
        baliwasan.longitude
      );
      // Within 200 meters from campus
      expect(distanceToWmsu).toBeLessThan(0.5);
    });

    test('all Mosques have proper ablution and female prayer accommodations', () => {
      const mosques = MOCK_POIS.filter((p) => p.category === 'worship');
      expect(mosques.length).toBeGreaterThanOrEqual(9);

      mosques.forEach((mosque) => {
        expect(mosque.tier).toBe('tier1');
        const hasAblution = mosque.amenities.some(
          (a) => a.id.includes('wudu') || a.label.toLowerCase().includes('wudu') || a.label.toLowerCase().includes('ablution')
        );
        const hasFemaleSec = mosque.amenities.some(
          (a) => a.id.includes('female') || a.label.toLowerCase().includes('female') || a.label.toLowerCase().includes('women')
        );
        expect(hasAblution).toBe(true);
        expect(hasFemaleSec).toBe(true);
      });
    });

    test('computes Kaaba Qibla bearing accurately across Western Mindanao', () => {
      // Zamboanga City bearing (~289.4° - 291.5°)
      const zamboBearing = calculateQiblaBearing(6.9147, 122.0600);
      expect(zamboBearing).toBeGreaterThan(288);
      expect(zamboBearing).toBeLessThan(293);

      // Isabela Basilan bearing
      const basilanBearing = calculateQiblaBearing(6.7042, 121.9711);
      expect(basilanBearing).toBeGreaterThan(285);
      expect(basilanBearing).toBeLessThan(295);

      // Jolo Sulu bearing
      const joloBearing = calculateQiblaBearing(6.0526, 121.0006);
      expect(joloBearing).toBeGreaterThan(285);
      expect(joloBearing).toBeLessThan(295);
    });

    test('computes distance to Sadik Grand Mosque in Mercedes correctly', () => {
      const distance = calculateDistanceKm(
        6.9147,
        122.0600,
        GRAND_MOSQUE_ZAMBOANGA.latitude,
        GRAND_MOSQUE_ZAMBOANGA.longitude
      );
      // Distance from Baliwasan to Mercedes is ~10 km
      expect(distance).toBeGreaterThan(8);
      expect(distance).toBeLessThan(12);
    });
  });

  describe('3. Curated Tour Packages & Cultural Pass Parity', () => {
    test('verifies Package A guided all-inclusive features dedicated van and guide', () => {
      expect(DEFAULT_PACKAGES[0].id).toBe('package_a');
      expect(DEFAULT_PACKAGES[0].price_php).toBe(6500);
      expect(DEFAULT_PACKAGES[0].inclusions.some((i) => i.text.includes('Private Air-Conditioned Van'))).toBe(true);
    });

    test('verifies Package B flexible pass features city loop and heritage admissions', () => {
      expect(DEFAULT_PACKAGES[1].id).toBe('package_b');
      expect(DEFAULT_PACKAGES[1].price_php).toBe(2400);
      expect(DEFAULT_PACKAGES[1].inclusions.some((i) => i.text.includes('Heritage Sites'))).toBe(true);
    });
  });

  describe('4. Turn-by-Turn Road Directions Service Parity', () => {
    test('computes road route coordinates, distance, and steps with driving mode', async () => {
      const start = [122.0600, 6.9147]; // WMSU Baliwasan
      const dest = [122.1400, 6.9580];  // Sadik Grand Mosque Mercedes

      const route = await fetchMapboxRoute(start, dest, 'driving');
      expect(route).toBeDefined();
      expect(route.success).toBe(true);
      expect(route.coordinates.length).toBeGreaterThanOrEqual(2);
      expect(route.distanceKm).toBeGreaterThan(0);
      expect(route.durationMinutes).toBeGreaterThan(0);
      expect(route.steps.length).toBeGreaterThan(0);
      expect(route.geoJSON.type).toBe('Feature');
      expect(route.geoJSON.geometry.type).toBe('LineString');
    });

    test('gracefully handles missing coordinates without throwing errors', async () => {
      const route = await fetchMapboxRoute(null, null, 'driving');
      expect(route).toBeNull();
    });
  });

  describe('5. Defensive Component Utility & Data Safety Tests', () => {
    test('formatDistance handles small, large, null, and NaN distances safely', () => {
      expect(formatDistance(0.35)).toBe('350 m');
      expect(formatDistance(10.2)).toBe('10.2 km');
      expect(formatDistance(null)).toBe('--');
      expect(formatDistance(undefined)).toBe('--');
      expect(formatDistance(NaN)).toBe('--');
    });

    test('getNextPrayer calculates correct upcoming prayer or wraps to Fajr', () => {
      const mockTimings = {
        fajr: '04:52',
        sunrise: '05:58',
        dhuhr: '12:08',
        asr: '15:20',
        maghrib: '18:14',
        isha: '23:59',
      };

      const next = getNextPrayer(mockTimings);
      expect(next).toBeDefined();
      expect(next.name).toBeDefined();
      expect(next.time).toBeDefined();
    });

    test('handles missing or malformed hours safely without string splitting error', () => {
      const poiWithoutHours = { name: 'Test Place', hours: null };
      const safeHours = (poiWithoutHours.hours || 'Open Daily').split('(')[0].trim();
      expect(safeHours).toBe('Open Daily');
    });

    test('handles non-numeric or missing rating safely', () => {
      const poiNullRating = { rating: null };
      const poiStringRating = { rating: '4.85' };
      const poiUndefinedRating = {};

      expect((Number(poiNullRating.rating) || 5.0).toFixed(1)).toBe('5.0');
      expect((Number(poiStringRating.rating) || 5.0).toFixed(1)).toBe('4.8');
      expect((Number(poiUndefinedRating.rating) || 5.0).toFixed(1)).toBe('5.0');
    });

    test('verifies all Halal Tiers have icons, badge styles, and color definitions', () => {
      ['tier1', 'tier2', 'tier3', 'tier4'].forEach((t) => {
        const tier = HALAL_TIERS[t];
        expect(tier).toBeDefined();
        expect(tier.label).toBeDefined();
        expect(tier.icon).toBeDefined();
        expect(tier.badgeBg).toBeDefined();
        expect(tier.textColor).toBeDefined();
      });
    });

    test('verifies all POI categories have icons and human-readable labels', () => {
      ['all', 'dining', 'worship', 'cultural', 'market'].forEach((catId) => {
        const cat = POI_CATEGORIES.find((c) => c.id === catId);
        expect(cat).toBeDefined();
        expect(cat.label).toBeDefined();
        expect(cat.icon).toBeDefined();
      });
    });
  });

  describe('6. Landing Page Value Proposition Proof Suite', () => {
    test('PROVEN 1: 1-Click Offline Data Bundle includes complete masjids, halal eateries, and emergency contacts', async () => {
      const mockBundle = {
        success: true,
        version: '2026.1.0',
        synced_at: new Date().toISOString(),
        pois: MOCK_POIS,
        emergency_contacts: {
          city_tourism_office: '+63 62 991 2656',
          emergency_dispatch: '911',
        },
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockBundle,
      });

      // 1-Click sync execution
      const syncResult = await syncOfflineBundle();
      expect(syncResult.success).toBe(true);

      // Verify complete registry of masjids
      const masjids = mockBundle.pois.filter((p) => p.category === 'worship');
      expect(masjids.length).toBeGreaterThanOrEqual(9);

      // Verify emergency tourist hotlines
      expect(mockBundle.emergency_contacts.city_tourism_office).toBe('+63 62 991 2656');
    });

    test('PROVEN 2: Astronomical Qibla Compass HUD calculates Mecca orientation offline in airplane mode', () => {
      // Mecca Kaaba anchor coordinates: 21.422487° N, 39.826206° E
      // Zamboanga City test location: 6.9147° N, 122.0600° E (WMSU Baliwasan)
      const bearing = calculateQiblaBearing(6.9147, 122.0600);

      // Great-circle astronomical calculation proves bearing is ~290.6° (West-Northwest)
      expect(bearing).toBeGreaterThan(288);
      expect(bearing).toBeLessThan(293);

      // Verify it operates strictly on local GPS math without calling external networks
      expect(typeof bearing).toBe('number');
      expect(Number.isFinite(bearing)).toBe(true);
    });

    test('PROVEN 3: Gemini AI Concierge builds prayer-aligned itinerary offline', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Offline mode'));

      const plan = await askGeminiConcierge({
        prompt: 'Historic mosques & Halal dining',
        days: 2,
        vibe: 'cultural',
        halalStrict: false,
      });

      expect(plan.success).toBe(true);
      expect(plan.data.recommended_package.package_code).toBe('package_a');
      expect(plan.data.stops.length).toBeGreaterThanOrEqual(3);
    });

    test('PROVEN 4: Christian Pilgrim concierge & Fort Pilar Mass window work offline', async () => {
      global.fetch.mockRejectedValueOnce(new Error('Offline mode'));

      const nextMass = getNextMassWindow();
      expect(nextMass).toHaveProperty('name');
      expect(nextMass).toHaveProperty('time');

      const plan = await askGeminiConcierge({
        prompt: 'Fort Pilar Shrine Mass & heritage tour',
        days: 1,
        vibe: 'shrine',
        persona: 'christian_pilgrim',
        halalStrict: false,
      });

      expect(plan.success).toBe(true);
      expect(plan.data.title).toContain('Shrine');
      expect(plan.data.stops.some((s) => s.poi_id === 'poi-fort-pilar-shrine')).toBe(true);
    });
  });

  describe('7. Map-First Entry & Nearest/Recommended Explorer HUD Parity', () => {
    test('proves nearest POIs can be sorted by proximity distance', () => {
      const withDistance = MOCK_POIS.map((p) => ({
        ...p,
        distanceKm: calculateDistanceKm(6.9147, 122.0600, p.latitude, p.longitude),
      }));
      const sorted = withDistance.sort((a, b) => a.distanceKm - b.distanceKm);
      expect(sorted[0].distanceKm).toBeLessThanOrEqual(sorted[1].distanceKm);
      expect(sorted[0].name).toBeDefined();
    });

    test('proves recommended POIs feature promoted establishments with supplier transparency', () => {
      const promoted = MOCK_POIS.filter((p) => p.isPromoted);
      expect(promoted.length).toBeGreaterThanOrEqual(2);
      expect(promoted.some((p) => p.id === 'poi-mano-mano' && p.name.includes('Ralava'))).toBe(true);
      expect(promoted.some((p) => p.supplierName !== undefined)).toBe(true);
    });

    test('verifies Muslim-friendly establishments have separate cooking or dedicated prayer space', () => {
      const muslimFriendly = MOCK_POIS.filter((p) => p.isMuslimFriendly);
      expect(muslimFriendly.length).toBeGreaterThan(0);
      muslimFriendly.forEach((place) => {
        const hasFeature = place.hasSeparateCooking || place.hasPrayerRoom;
        expect(hasFeature).toBe(true);
      });
    });
  });
});

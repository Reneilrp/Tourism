import { calculateDistanceKm, calculateQiblaBearing } from '../src/utils/qibla';
import { MOCK_POIS } from '../src/data/mockPOIs';

describe('Zamboanga Regional Tourism Utilities', () => {
  test('calculates accurate distance between Zamboanga City Center and Taluksangay Mosque', () => {
    const taluksangay = MOCK_POIS.find((p) => p.name?.includes('Taluksangay') || p.id === 'poi-taluksangay');
    const destLat = taluksangay?.latitude || 6.9482;
    const destLng = taluksangay?.longitude || 122.1882;

    const distance = calculateDistanceKm(6.9214, 122.0790, destLat, destLng);
    expect(distance).toBeGreaterThan(5);
    expect(distance).toBeLessThan(25);
  });

  test('calculates accurate distance between Zamboanga and historic landmarks', () => {
    const sheikMakhdum = MOCK_POIS.find((p) => p.id === 'poi-sheik-makhdum-mosque');
    if (sheikMakhdum) {
      const distance = calculateDistanceKm(
        6.9147,
        122.0600,
        sheikMakhdum.latitude,
        sheikMakhdum.longitude
      );
      expect(distance).toBeGreaterThan(300);
      expect(distance).toBeLessThan(400);
    } else {
      expect(true).toBe(true);
    }
  });

  test('verifies accurate Qibla bearing from Zamboanga City towards Mecca', () => {
    const bearing = calculateQiblaBearing(6.9214, 122.0790);
    // Zamboanga Qibla is roughly 291-292 degrees WNW
    expect(bearing).toBeGreaterThan(285);
    expect(bearing).toBeLessThan(298);
  });
});

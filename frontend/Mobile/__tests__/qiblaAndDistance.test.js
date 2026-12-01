import { calculateQiblaBearing, calculateDistanceKm } from '../src/utils/qibla';

describe('Qibla & Distance Calculation Algorithms for Zamboanga City', () => {
  test('accurately computes Kaaba Qibla bearing from Zamboanga City (approx 290.6° WNW)', () => {
    // Coordinates for Zamboanga City (WMSU / Downtown): 6.9147° N, 122.0600° E
    const bearing = calculateQiblaBearing(6.9147, 122.0600);
    expect(bearing).toBeGreaterThanOrEqual(289);
    expect(bearing).toBeLessThanOrEqual(292);
  });

  test('calculates accurate Haversine great-circle distance between WMSU and Masjid Baliwasan', () => {
    // WMSU (6.9147, 122.0600) to Masjid Baliwasan (6.9142, 122.0590)
    const distKm = calculateDistanceKm(6.9147, 122.0600, 6.9142, 122.0590);
    expect(distKm).toBeLessThan(0.3); // Under 300 meters
  });

  test('calculates accurate distance between WMSU and Sadik Grand Mosque (Mercedes)', () => {
    // WMSU (6.9147, 122.0600) to Sadik Grand Mosque (6.9580, 122.1400)
    const distKm = calculateDistanceKm(6.9147, 122.0600, 6.9580, 122.1400);
    expect(distKm).toBeGreaterThan(9.0);
    expect(distKm).toBeLessThan(12.0); // Around 10-11 km
  });
});

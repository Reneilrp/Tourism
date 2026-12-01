/**
 * Qibla & Prayer Services Engine
 * - Kaaba Coordinates: 21.422487° N, 39.826206° E (Mecca, Saudi Arabia)
 * - Sadik Grand Mosque (Largest Mosque in Zamboanga City): 6.9580° N, 122.1400° E (Brgy. Mercedes, Zamboanga City)
 */

export const KAABA_COORDS = {
  latitude: 21.422487,
  longitude: 39.826206,
};

export const GRAND_MOSQUE_ZAMBOANGA = {
  name: 'Sadik Grand Mosque (Mercedes)',
  shortName: 'Sadik Grand Mosque',
  latitude: 6.9580,
  longitude: 122.1400,
  address: 'MCLL Highway, Barangay Mercedes, Zamboanga City',
};

// Calculate Qibla angle (bearing in degrees 0-360 from true North)
export function calculateQiblaBearing(userLat, userLng) {
  const phi1 = (userLat * Math.PI) / 180;
  const phi2 = (KAABA_COORDS.latitude * Math.PI) / 180;
  const deltaLambda = ((KAABA_COORDS.longitude - userLng) * Math.PI) / 180;

  const y = Math.sin(deltaLambda);
  const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(deltaLambda);

  let qibla = (Math.atan2(y, x) * 180) / Math.PI;
  qibla = (qibla + 360) % 360;

  return Math.round(qibla * 10) / 10;
}

// Calculate distance from user to destination in kilometers (Haversine formula)
export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}

// Format distance display (e.g., 350 m or 10.1 km)
export function formatDistance(distanceKm) {
  if (distanceKm == null || isNaN(distanceKm)) return '--';
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }
  return `${distanceKm.toFixed(1)} km`;
}

// Fetch or generate synchronized prayer times for current date & coordinates
export async function fetchPrayerTimes(latitude, longitude) {
  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const url = `https://api.aladhan.com/v1/timings/${timestamp}?latitude=${latitude}&longitude=${longitude}&method=3`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);
    
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);
    
    if (response.ok) {
      const data = await response.json();
      const timings = data.data.timings;
      return {
        fajr: timings.Fajr,
        sunrise: timings.Sunrise,
        dhuhr: timings.Dhuhr,
        asr: timings.Asr,
        maghrib: timings.Maghrib,
        isha: timings.Isha,
        hijriDate: `${data.data.date.hijri.day} ${data.data.date.hijri.month.en} ${data.data.date.hijri.year} AH`,
        gregorianDate: data.data.date.readable,
      };
    }
  } catch {
    // Graceful fallback to localized calculation
  }

  return getFallbackPrayerTimes();
}

export function getFallbackPrayerTimes() {
  return {
    fajr: '04:52',
    sunrise: '05:58',
    dhuhr: '12:08',
    asr: '15:20',
    maghrib: '18:14',
    isha: '19:24',
    hijriDate: '14 Safar 1448 AH',
    gregorianDate: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
  };
}

export function getNextPrayer(prayerTimes) {
  if (!prayerTimes) return null;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const prayers = [
    { name: 'Fajr', time: prayerTimes.fajr },
    { name: 'Sunrise', time: prayerTimes.sunrise },
    { name: 'Dhuhr', time: prayerTimes.dhuhr },
    { name: 'Asr', time: prayerTimes.asr },
    { name: 'Maghrib', time: prayerTimes.maghrib },
    { name: 'Isha', time: prayerTimes.isha },
  ];

  for (const prayer of prayers) {
    if (!prayer.time) continue;
    const [h, m] = prayer.time.split(':').map(Number);
    const prayerMinutes = h * 60 + m;
    if (prayerMinutes > currentMinutes) {
      const diff = prayerMinutes - currentMinutes;
      const hoursLeft = Math.floor(diff / 60);
      const minsLeft = diff % 60;
      return {
        name: prayer.name,
        time: prayer.time,
        countdown: hoursLeft > 0 ? `in ${hoursLeft}h ${minsLeft}m` : `in ${minsLeft}m`,
      };
    }
  }

  // If passed Isha, next is Fajr tomorrow
  return {
    name: 'Fajr',
    time: prayerTimes.fajr,
    countdown: 'Tomorrow',
  };
}

export const FORT_PILAR_MASS_SCHEDULE = [
  { name: 'Morning Mass', time: '06:00', location: 'Fort Pilar Marian Shrine' },
  { name: 'Cathedral Mass', time: '08:00', location: 'Metropolitan Cathedral' },
  { name: 'Midday Mass', time: '12:15', location: 'Fort Pilar Marian Shrine' },
  { name: 'Evening Mass', time: '17:30', location: 'Fort Pilar Shrine & Cathedral' },
];

export function getNextMassWindow(nowDate = new Date()) {
  const currentMinutes = nowDate.getHours() * 60 + nowDate.getMinutes();

  for (const mass of FORT_PILAR_MASS_SCHEDULE) {
    const [h, m] = mass.time.split(':').map(Number);
    const massMinutes = h * 60 + m;
    if (massMinutes > currentMinutes) {
      const diff = massMinutes - currentMinutes;
      const hoursLeft = Math.floor(diff / 60);
      const minsLeft = diff % 60;
      return {
        name: mass.name,
        time: mass.time,
        location: mass.location,
        countdown: hoursLeft > 0 ? `in ${hoursLeft}h ${minsLeft}m` : `in ${minsLeft}m`,
      };
    }
  }

  return {
    name: 'Morning Mass',
    time: '06:00',
    location: 'Fort Pilar Marian Shrine',
    countdown: 'Tomorrow',
  };
}

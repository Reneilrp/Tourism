/**
 * Mapbox Configuration for Hermosa Tourism (Zamboanga City, Philippines)
 * Uses EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN from .env
 */

export const MAPBOX_CONFIG = {
  accessToken:
    process.env.EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    '',
  defaultStyle: 'mapbox://styles/mapbox/outdoors-v12',
  streetsStyle: 'mapbox://styles/mapbox/streets-v12',
  satelliteStyle: 'mapbox://styles/mapbox/satellite-streets-v12',
  initialCenter: [122.1050, 6.9300], // Frames Downtown, Mercedes Grand Mosque, and Taluksangay [longitude, latitude]
  initialZoom: 12.5,
};

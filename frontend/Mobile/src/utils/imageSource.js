import { API_ORIGIN } from '../services/api';

const LOCAL_POI_IMAGES = {
  '/SadikGrandMosque.webp': require('../../assets/SadikGrandMosque.webp'),
  '/SadikGrandMosque2.jpg': require('../../assets/SadikGrandMosque2.jpg'),
  '/TaluksangayMosque.jpg': require('../../assets/TaluksangayMosque.jpg'),
};

const DEFAULT_POI_IMAGE = LOCAL_POI_IMAGES['/SadikGrandMosque.webp'];

/**
 * Resolve a POI image string or bundled asset into a React Native Image source.
 * Maps relative web paths (e.g. '/SadikGrandMosque.webp') to bundled assets so
 * both local mock data and backend API records render offline on iOS and Android.
 */
export function resolvePoiImage(image) {
  if (!image) return DEFAULT_POI_IMAGE;
  if (typeof image !== 'string') return image;
  if (LOCAL_POI_IMAGES[image]) return LOCAL_POI_IMAGES[image];
  if (image.startsWith('http://') || image.startsWith('https://') || image.startsWith('data:')) {
    return { uri: image };
  }
  if (image.startsWith('/')) {
    return { uri: `${API_ORIGIN}${image}` };
  }
  return { uri: image };
}

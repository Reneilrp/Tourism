jest.mock('react-native', () => ({
  Platform: {
    OS: 'android',
    select: jest.fn((dict) => dict.android || dict.default),
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => {}),
}));

describe('Mobile Compatibility: Env API URL & Image Asset Resolution', () => {
  const ORIGINAL_ENV = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...ORIGINAL_ENV };
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  test('uses EXPO_PUBLIC_API_BASE_URL when set and strips trailing slashes', () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://safargo-api.run.app/api/v1///';
    const { API_BASE_URL, API_ORIGIN } = require('../src/services/api');

    expect(API_BASE_URL).toBe('https://safargo-api.run.app/api/v1');
    expect(API_ORIGIN).toBe('https://safargo-api.run.app');
  });

  test('falls back to Android emulator host when EXPO_PUBLIC_API_BASE_URL is unset', () => {
    delete process.env.EXPO_PUBLIC_API_BASE_URL;
    const { API_BASE_URL } = require('../src/services/api');

    expect(API_BASE_URL).toBe('http://10.0.2.2:8000/api/v1');
  });

  test('resolves bundled local POI image paths and remote URLs cleanly', () => {
    process.env.EXPO_PUBLIC_API_BASE_URL = 'https://safargo-api.run.app/api/v1';
    const { resolvePoiImage } = require('../src/utils/imageSource');

    // Bundled local assets resolve to numeric/mocked static asset IDs (not relative URI strings)
    expect(resolvePoiImage('/SadikGrandMosque.webp')).toBe(1);
    expect(resolvePoiImage('/TaluksangayMosque.jpg')).toBe(1);
    expect(resolvePoiImage(null)).toBe(1);

    // Remote HTTPS URLs stay { uri }
    expect(resolvePoiImage('https://images.unsplash.com/photo-123')).toEqual({
      uri: 'https://images.unsplash.com/photo-123',
    });

    // Other relative paths resolve against API_ORIGIN
    expect(resolvePoiImage('/uploads/poi-photo.jpg')).toEqual({
      uri: 'https://safargo-api.run.app/uploads/poi-photo.jpg',
    });
  });
});

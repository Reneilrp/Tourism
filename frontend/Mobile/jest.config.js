module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)'],
  transformIgnorePatterns: [
    'node_modules/(?!(expo|@expo|react-native|@react-native|@react-navigation)/)',
  ],
  moduleNameMapper: {
    '^expo/virtual/env$': '<rootDir>/__tests__/__mocks__/expoEnvMock.js',
    '\\.(png|jpg|jpeg|webp|gif|svg)$': '<rootDir>/__tests__/__mocks__/assetMock.js',
  },
};

/* eslint-disable @typescript-eslint/no-require-imports */
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));

// Expo's own mock returns undefined for everything; use Node's real implementations.
jest.mock('expo-crypto', () => {
  const { createHash, randomUUID } = require('node:crypto');
  return {
    randomUUID,
    CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
    digestStringAsync: async (_: string, text: string) =>
      createHash('sha256').update(text).digest('hex'),
  };
});

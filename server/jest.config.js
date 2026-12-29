module.exports = {
  testEnvironment: 'node',
  testMatch: ['**/tests/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/helpers/envSetup.js'],
  clearMocks: true,
  verbose: true,
  testTimeout: 15000,
};

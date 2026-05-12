import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/src/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'js', 'json'],
  clearMocks: true,
  verbose: false,
  testTimeout: 60_000,
  maxWorkers: 1,
  // Avoid dotenv loading surprises in tests; tests set env explicitly.
};

export default config;


/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['**/__tests__/**/*.test.ts', '**/*.test.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  coverageDirectory: 'coverage',
  collectCoverageFrom: [
    'src/**/*.ts',
    '!src/index.ts',
    '!src/db/migrations/**',
    '!src/db/seeds/**',
    '!src/db/migrate.ts',
    '!src/config/passport.ts',
  ],
  coverageThreshold: {
    global: {
      branches: 75,
      functions: 93,
      lines: 93,
      statements: 93,
    },
  },
};

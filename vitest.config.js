import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    env: { DB_NAME: process.env.TEST_DB_NAME || 'studyroom_test' },
    fileParallelism: false,
    testTimeout: 15000,
    hookTimeout: 30000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      exclude: ['src/index.js'],
      reporter: ['text', 'html', 'lcov'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 }
    }
  }
})

import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    hookTimeout: 60000,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      exclude: ['src/index.js', 'src/js-practice.js', 'src/hospitalData.js', 'src/main.js'],
      reporter: ['text', 'html', 'lcov'],
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 }
    }
  }
})

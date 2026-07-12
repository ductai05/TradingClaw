import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'mock-vitest-post-transform',
      enforce: 'post',
      transform(code, id) {
        if (id.includes('.test.') || id.includes('.spec.')) {
          const hasVitest = /from\s+['"]vitest['"]/g.test(code);
          if (hasVitest) {
            const cleaned = code.replace(/import\s+\{[^}]*\}\s+from\s+['"]vitest['"]/g, 'import "@/test/mock-vitest.ts";');
            const injected = `const { beforeEach, afterEach, beforeAll, afterAll, describe, it, test, expect } = globalThis;\n` + cleaned;
            return {
              code: injected,
              map: null
            }
          }
        }
      }
    }
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    globals: true,
    fileParallelism: false,
    hookTimeout: 15000,
    testTimeout: 15000,
    setupFiles: ['./src/test/setup.ts'],
    environment: 'jsdom',
  },
})

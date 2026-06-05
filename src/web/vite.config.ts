import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import type { PluginOption } from 'vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig(async () => {
  const plugins: PluginOption[] = [react()]

  if (!process.env.VITEST) {
    const { default: tailwindcss } = await import('@tailwindcss/vite')
    plugins.push(tailwindcss())
  }

  return {
    plugins,
    resolve: {
      alias: { '@': path.resolve(__dirname, './src') },
    },
    server: { port: 5173 },
    test: {
      fileParallelism: false,
      hookTimeout: 15000,
      testTimeout: 15000,
      setupFiles: ['./src/test/setup.ts'],
    },
  }
})

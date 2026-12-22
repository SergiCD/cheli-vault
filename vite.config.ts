import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { installFiles } from './registry/install.plugin.ts'

export default defineConfig({
  // Order matters: the router plugin generates the route tree before React compiles it.
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss(), installFiles()],
  resolve: {
    // `@/…` points at src/, and `@registry/…` at the component library itself.
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@registry': fileURLToPath(new URL('./registry', import.meta.url)),
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts', 'registry/**/*.test.ts'],
    // the token test reads the stylesheets
    css: true,
  },
})

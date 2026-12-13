import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { createSocioBotHandler } from './server/sociobot.js'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const handler = createSocioBotHandler({
    apiKey: env.GEMINI_API_KEY,
    model: env.GEMINI_MODEL || undefined
  })

  const sociobot = {
    name: 'sociobot-api',
    configureServer(server) {
      server.middlewares.use('/api/sociobot', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/sociobot', handler)
    },
  }

  return {
    plugins: [react(), sociobot],

    define: {
      'process.env': {},
    },

    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },

    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/setupTests.js',
    },
  }
})
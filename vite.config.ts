import { defineConfig, type Plugin, type ViteDevServer, type PreviewServer } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import type { IncomingMessage, ServerResponse } from 'node:http'

/**
 * Serves the Vercel function in api/activity.ts during `vite dev` and
 * `vite preview`, so the live practice section works locally too.
 * In production Vercel runs the same file as a serverless function.
 */
function activityApi(): Plugin {
  type Handler = (req: IncomingMessage, res: ServerResponse) => Promise<void>
  const mount = (server: ViteDevServer | PreviewServer, load: () => Promise<Handler>) => {
    server.middlewares.use('/api/activity', (req, res) => {
      load()
        .then((handler) => handler(req, res))
        .catch((e: unknown) => {
          res.statusCode = 500
          res.end(String(e))
        })
    })
  }
  return {
    name: 'local-activity-api',
    configureServer(server) {
      mount(server, async () => (await server.ssrLoadModule('/api/activity.ts')).default as Handler)
    },
    async configurePreviewServer(server) {
      const { createServer } = await import('vite')
      const vite = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
      mount(server, async () => (await vite.ssrLoadModule('/api/activity.ts')).default as Handler)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), activityApi()],
})

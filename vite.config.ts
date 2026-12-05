import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function appVersionPlugin(): Plugin {
  const buildVersion = new Date().toISOString()
  let currentDevVersion = buildVersion

  return {
    name: 'app-version-plugin',
    config() {
      return {
        define: {
          __APP_VERSION__: JSON.stringify(buildVersion),
        },
      }
    },
    writeBundle(options) {
      const outDir = options.dir ? path.resolve(options.dir) : path.resolve('dist')
      fs.mkdirSync(outDir, { recursive: true })
      fs.writeFileSync(
        path.join(outDir, 'version.json'),
        JSON.stringify({ version: buildVersion }, null, 2) + '\n',
        'utf8'
      )
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const pathname = req.url?.split('?')[0]

        if (req.method === 'GET' && pathname === '/version.json') {
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ version: currentDevVersion }))
          return
        }

        if (req.method === 'POST' && pathname === '/__dev/bump-version') {
          currentDevVersion = new Date().toISOString()
          res.statusCode = 200
          res.setHeader('Content-Type', 'application/json')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify({ version: currentDevVersion }))
          return
        }

        next()
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), appVersionPlugin()],
})

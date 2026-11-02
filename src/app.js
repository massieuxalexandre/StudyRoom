/**
 * Express app configuration.
 * Responsibilities:
 *  - Base routes (/, /health)
 *  - Auto-mount all routers in src/routes/auto/*.route.js
 *  - Global error handler (consistent JSON for errors)
 */
import express from 'express'
import { readdir } from 'node:fs/promises'
import { errorHandler } from './utils/errorHandler.js'

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))
app.use((req, _res, next) => {
  req.body ??= {}
  next()
})
// Simple root + health endpoints
app.get('/', (_req, res) => res.json({ ok: true, message: 'StudyRoom API' }))
app.get('/health', (_req, res) => res.status(200).send('OK'))

// Auto-mount all routers placed under src/routes/auto
const autoDirectory = new URL('./routes/auto/', import.meta.url)
const files = (await readdir(autoDirectory)).filter(name => name.endsWith('.route.js')).sort()
for (const file of files) {
  const { default: router } = await import(new URL(file, autoDirectory).href)
  app.use(router)
}

// Global error middleware last
app.use((_req, res) => res.status(404).json({ error: true, message: 'Route not found' }))
app.use(errorHandler)

export default app

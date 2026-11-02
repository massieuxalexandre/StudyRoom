/**
 * App entrypoint.
 * We keep the HTTP listener separate from the Express app instance so
 * tests can import `app` without opening a real port.
 */
import app from './app.js'
import { config } from './config.js'
import { pool } from './db/pool.js'

try {
  await pool.query('SELECT 1')
  const server = app.listen(config.port, () => {
    console.log(`[StudyRoom] http://localhost:${config.port}`)
  })
  const shutdown = () => server.close(async () => {
    await pool.end()
    process.exit(0)
  })
  process.on('SIGINT', shutdown)
  process.on('SIGTERM', shutdown)
} catch (err) {
  console.error('Cannot connect to MySQL. Check .env, then run npm run db:init.', err.code || err.message)
  await pool.end()
  process.exitCode = 1
}

import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'

// This check uses the isolated test database and a temporary HTTP port.
process.env.DB_NAME = process.env.TEST_DB_NAME || 'studyroom_test'
if (!process.env.DB_NAME.endsWith('_test')) throw new Error('Use a database ending in _test')
if (!process.env.npm_execpath) throw new Error('Run this script with npm run test:postman')

const { default: app } = await import('../src/app.js')
const { pool } = await import('../src/db/pool.js')
const { initializeDatabase, seedDatabase } = await import('./database.js')
let server
try {
  await initializeDatabase()
  await seedDatabase()
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const baseUrl = `http://127.0.0.1:${server.address().port}`
  const collection = fileURLToPath(new URL('../postman/StudyRoom.postman_collection.json', import.meta.url))
  const child = spawn(process.execPath, [
    process.env.npm_execpath, 'exec', '--yes', '--package=newman@6.2.2', '--',
    'newman', 'run', collection, '--env-var', `baseUrl=${baseUrl}`, '--reporters', 'cli'
  ], { stdio: 'inherit' })
  const [code] = await once(child, 'exit')
  process.exitCode = code ?? 1
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  if (server) {
    server.closeAllConnections()
    await new Promise(resolve => server.close(resolve))
  }
  await pool.end()
}

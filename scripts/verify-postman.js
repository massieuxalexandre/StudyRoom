import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { fileURLToPath } from 'node:url'
import app from '../src/app.js'

if (!process.env.npm_execpath) throw new Error('Run with npm run test:postman')
// A fresh process has its own empty arrays, and an ephemeral port avoids conflicts.
const server = app.listen(0, '127.0.0.1')
try {
  await once(server, 'listening')
  const collection = fileURLToPath(new URL('../postman/StudyRoom.postman_collection.json', import.meta.url))
  const child = spawn(process.execPath, [
    process.env.npm_execpath, 'exec', '--yes', '--package=newman@6.2.3', '--',
    'newman', 'run', collection, '--env-var', `baseUrl=http://127.0.0.1:${server.address().port}`
  ], { stdio: 'inherit' })
  const [code] = await once(child, 'exit')
  process.exitCode = code ?? 1
} catch (err) {
  console.error(err.message)
  process.exitCode = 1
} finally {
  server.closeAllConnections()
  await new Promise(resolve => server.close(resolve))
}

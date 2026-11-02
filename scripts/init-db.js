import { pool } from '../src/db/pool.js'
import { initializeDatabase } from './database.js'

try {
  await initializeDatabase()
  console.log('StudyRoom schema ready.')
} catch (err) {
  console.error('Database initialization failed:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}

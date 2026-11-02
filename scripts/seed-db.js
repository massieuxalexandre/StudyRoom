import { pool } from '../src/db/pool.js'
import { seedDatabase } from './database.js'

try {
  await seedDatabase()
  console.log('Demo data ready. Accounts and passwords are documented in README.md.')
} catch (err) {
  console.error('Database seeding failed:', err.message)
  process.exitCode = 1
} finally {
  await pool.end()
}

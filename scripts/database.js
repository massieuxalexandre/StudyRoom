import { readFile } from 'node:fs/promises'
import { pool, transaction } from '../src/db/pool.js'
import { hashPassword } from '../src/services/passwords.js'

export async function initializeDatabase () {
  const schema = await readFile(new URL('../database/schema.sql', import.meta.url), 'utf8')
  for (const statement of schema.split(';').map(part => part.trim()).filter(Boolean)) {
    await pool.query(statement)
  }
}

export async function seedDatabase () {
  // These accounts are for local demonstrations only; seeding never overwrites users.
  const accounts = [
    ['Admin StudyRoom', 'admin@studyroom.local', 'AdminDemo123!', 'admin'],
    ['Alice Étudiante', 'alice@studyroom.local', 'StudentDemo123!', 'student'],
    ['Bob Étudiant', 'bob@studyroom.local', 'StudentDemo123!', 'student']
  ]
  const hashes = await Promise.all(accounts.map(account => hashPassword(account[2])))
  await transaction(async connection => {
    for (const [index, [name, email, , role]] of accounts.entries()) {
      await connection.execute(
        `INSERT INTO users (name, email, passwordHash, role) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE email = email`, [name, email, hashes[index], role]
      )
    }
    await connection.execute("INSERT INTO schools (schoolId, name, address) VALUES (1, 'Campus Démo', '1 rue du Campus') ON DUPLICATE KEY UPDATE schoolId = schoolId")
    await connection.execute("INSERT INTO buildings (buildingId, name, address, schoolId) VALUES (1, 'Bâtiment A', '1 rue du Campus', 1) ON DUPLICATE KEY UPDATE buildingId = buildingId")
    await connection.execute("INSERT INTO rooms (roomId, name, capacity, floor, buildingId) VALUES (1, 'Salle A101', 6, 1, 1), (2, 'Salle A102', 12, 1, 1) ON DUPLICATE KEY UPDATE roomId = roomId")
    const tomorrow = new Date()
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
    const date = tomorrow.toISOString().slice(0, 10)
    for (const roomId of [1, 2]) {
      for (const hour of ['09', '10', '11']) {
        await connection.execute(
          `INSERT INTO time_slots (date, startTime, endTime, available, roomId) VALUES (?, ?, ?, TRUE, ?)
           ON DUPLICATE KEY UPDATE timeSlotId = timeSlotId`, [date, `${hour}:00:00`, `${Number(hour) + 1}:00:00`, roomId]
        )
      }
    }
  })
}

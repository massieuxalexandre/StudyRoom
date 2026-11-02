import { pool, transaction } from '../db/pool.js'
import { httpError, requireFound } from '../utils/http.js'

export async function getSchool (schoolId) {
  const [rows] = await pool.execute('SELECT * FROM schools WHERE schoolId = ?', [schoolId])
  return requireFound(rows[0], 'School not found')
}

export async function getRoom (roomId, database = pool, lock = false) {
  const [rows] = await database.execute(`SELECT * FROM rooms WHERE roomId = ?${lock ? ' FOR UPDATE' : ''}`, [roomId])
  return requireFound(rows[0], 'Room not found')
}

export async function saveRoom (roomId, room) {
  return transaction(async connection => {
    if (roomId) await getRoom(roomId, connection, true)
    const [buildings] = await connection.execute('SELECT buildingId FROM buildings WHERE buildingId = ?', [room.buildingId])
    requireFound(buildings[0], 'Building not found')
    const values = [room.name, room.capacity, room.floor, room.buildingId]
    if (roomId) {
      await connection.execute('UPDATE rooms SET name = ?, capacity = ?, floor = ?, buildingId = ? WHERE roomId = ?', [...values, roomId])
    } else {
      const [result] = await connection.execute('INSERT INTO rooms (name, capacity, floor, buildingId) VALUES (?, ?, ?, ?)', values)
      roomId = result.insertId
    }
    return getRoom(roomId, connection)
  })
}

export async function deleteRoom (roomId) {
  await transaction(async connection => {
    await getRoom(roomId, connection, true)
    const [reservations] = await connection.execute(
      `SELECT r.reservationId FROM reservations r JOIN time_slots t ON t.timeSlotId = r.timeSlotId
       WHERE t.roomId = ? LIMIT 1`, [roomId]
    )
    // Keep reservation history intact, including cancelled reservations.
    if (reservations.length) throw httpError(409, 'A room with reservation history cannot be deleted')
    await connection.execute('DELETE FROM time_slots WHERE roomId = ?', [roomId])
    await connection.execute('DELETE FROM rooms WHERE roomId = ?', [roomId])
  })
}

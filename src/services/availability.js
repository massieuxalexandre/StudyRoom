import { pool, transaction } from '../db/pool.js'
import { getRoom } from './catalog.js'
import { httpError, requireFound } from '../utils/http.js'

export async function listAvailability (roomId, date, database = pool) {
  const params = [roomId]
  let filter = ''
  if (date) {
    filter = ' AND t.date = ?'
    params.push(date)
  }
  const [rows] = await database.execute(
    `SELECT t.timeSlotId, t.roomId, t.date, t.startTime, t.endTime,
      (t.available = TRUE AND NOT EXISTS (
        SELECT 1 FROM reservations r WHERE r.activeTimeSlotId = t.timeSlotId
      )) AS available
     FROM time_slots t WHERE t.roomId = ?${filter} ORDER BY t.date, t.startTime`, params
  )
  return rows.map(row => ({ ...row, available: Boolean(row.available) }))
}

export async function updateAvailability (roomId, slots) {
  return transaction(async connection => {
    // All slot changes and bookings take this room lock in the same order.
    await getRoom(roomId, connection, true)
    for (const slot of slots) {
      if (slot.timeSlotId) {
        const [existing] = await connection.execute('SELECT * FROM time_slots WHERE timeSlotId = ? AND roomId = ?', [slot.timeSlotId, roomId])
        const original = requireFound(existing[0], 'Time slot not found in this room')
        const [bookings] = await connection.execute('SELECT status FROM reservations WHERE timeSlotId = ?', [slot.timeSlotId])
        if (bookings.some(booking => booking.status === 'active')) {
          throw httpError(409, 'An actively reserved time slot cannot be changed')
        }
        if (bookings.length && (original.date !== slot.date || original.startTime !== slot.startTime || original.endTime !== slot.endTime)) {
          throw httpError(409, 'Dates and times with reservation history cannot be changed')
        }
      }
      const [overlaps] = await connection.execute(
        `SELECT timeSlotId FROM time_slots WHERE roomId = ? AND date = ?
         AND startTime < ? AND endTime > ? AND timeSlotId <> ?`,
        [roomId, slot.date, slot.endTime, slot.startTime, slot.timeSlotId || 0]
      )
      if (overlaps.length) throw httpError(409, 'Time slots in the same room cannot overlap')
      const values = [slot.date, slot.startTime, slot.endTime, slot.available]
      if (slot.timeSlotId) {
        await connection.execute('UPDATE time_slots SET date = ?, startTime = ?, endTime = ?, available = ? WHERE timeSlotId = ?', [...values, slot.timeSlotId])
      } else {
        await connection.execute('INSERT INTO time_slots (date, startTime, endTime, available, roomId) VALUES (?, ?, ?, ?, ?)', [...values, roomId])
      }
    }
    return listAvailability(roomId, undefined, connection)
  })
}

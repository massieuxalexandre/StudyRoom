import { pool, transaction } from '../db/pool.js'
import { getRoom } from './catalog.js'
import { httpError, requireFound } from '../utils/http.js'

const reservationSelect = `SELECT r.reservationId, r.studentId, r.timeSlotId, r.status,
  t.roomId, t.date, t.startTime, t.endTime FROM reservations r
  JOIN time_slots t ON t.timeSlotId = r.timeSlotId`

export async function listReservations (user) {
  const [rows] = await pool.execute(
    `${reservationSelect}${user.role === 'admin' ? '' : ' WHERE r.studentId = ?'} ORDER BY t.date, t.startTime, r.reservationId`,
    user.role === 'admin' ? [] : [user.userId]
  )
  return rows
}

export async function createReservation (user, timeSlotId) {
  if (user.role !== 'student') throw httpError(403, 'Only students can create reservations')
  return transaction(async connection => {
    const [initial] = await connection.execute('SELECT roomId FROM time_slots WHERE timeSlotId = ?', [timeSlotId])
    requireFound(initial[0], 'Time slot not found')
    await getRoom(initial[0].roomId, connection, true)
    const [slots] = await connection.execute('SELECT * FROM time_slots WHERE timeSlotId = ? FOR UPDATE', [timeSlotId])
    const slot = requireFound(slots[0], 'Time slot not found')
    const [active] = await connection.execute('SELECT reservationId FROM reservations WHERE activeTimeSlotId = ? FOR UPDATE', [timeSlotId])
    if (!slot.available || active.length) throw httpError(409, 'Time slot is no longer available')
    const start = new Date(`${slot.date}T${slot.startTime}Z`)
    if (start <= new Date()) throw httpError(400, 'Cannot reserve a past time slot')
    const [result] = await connection.execute('INSERT INTO reservations (studentId, timeSlotId) VALUES (?, ?)', [user.userId, timeSlotId])
    const [rows] = await connection.execute(`${reservationSelect} WHERE r.reservationId = ?`, [result.insertId])
    return rows[0]
  })
}

export async function cancelReservation (user, reservationId) {
  await transaction(async connection => {
    const [initial] = await connection.execute(`${reservationSelect} WHERE r.reservationId = ?`, [reservationId])
    const initialReservation = requireFound(initial[0], 'Reservation not found')
    if (initialReservation.studentId !== user.userId) throw httpError(403, 'You can only cancel your own reservations')
    await getRoom(initialReservation.roomId, connection, true)
    const [rows] = await connection.execute('SELECT status FROM reservations WHERE reservationId = ? FOR UPDATE', [reservationId])
    if (rows[0].status === 'cancelled') return
    await connection.execute("UPDATE reservations SET status = 'cancelled' WHERE reservationId = ?", [reservationId])
    // Availability is derived from active reservations, so cancellation releases the slot.
  })
}

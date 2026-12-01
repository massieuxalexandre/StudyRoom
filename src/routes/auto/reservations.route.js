import { Router } from 'express'
import { rooms, students, reservations } from '../../data.js'
import { isPositiveId, isValidDate, timeSlots, validateId } from '../../utils/validation.js'

const router = Router()
let nextId = 1
router.param('id', validateId)

router.get('/api/reservations', (_req, res) => res.json(reservations))

router.get('/api/reservations/:id', (req, res) => {
  const reservation = reservations.find(reservation => reservation.id === Number(req.params.id))
  if (!reservation) return res.status(404).json({ error: true, message: 'Reservation not found' })
  res.json(reservation)
})

function validateReservation (req, res, next) {
  for (const value of [req.body.roomId, req.body.studentId]) {
    if (!isPositiveId(value)) {
      return res.status(400).json({ error: true, message: 'Expected a positive integer ID' })
    }
  }
  const roomId = Number(req.body.roomId)
  const studentId = Number(req.body.studentId)
  const date = req.body.date
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: true, message: 'date must use YYYY-MM-DD' })
  }
  if (!isValidDate(date)) {
    return res.status(400).json({ error: true, message: 'Invalid date' })
  }
  const timeSlot = req.body.timeSlot
  if (!timeSlots.includes(timeSlot)) {
    return res.status(400).json({ error: true, message: 'Invalid timeSlot' })
  }
  if (!rooms.some(room => room.id === roomId)) {
    return res.status(404).json({ error: true, message: 'Room not found' })
  }
  if (!students.some(student => student.id === studentId)) {
    return res.status(404).json({ error: true, message: 'Student not found' })
  }
  next()
}

function reservationFields (body) {
  return { roomId: Number(body.roomId), studentId: Number(body.studentId), date: body.date, timeSlot: body.timeSlot }
}

function hasConflict (data, ignoredId) {
  return reservations.some(reservation => reservation.id !== ignoredId &&
    reservation.roomId === data.roomId && reservation.date === data.date && reservation.timeSlot === data.timeSlot)
}

router.post('/api/reservations', validateReservation, (req, res) => {
  const data = reservationFields(req.body)
  if (hasConflict(data)) {
    return res.status(409).json({ error: true, message: 'This room is already reserved for this date and time slot' })
  }
  const reservation = { id: nextId++, ...data }
  reservations.push(reservation)
  res.status(201).json(reservation)
})

router.put('/api/reservations/:id', validateReservation, (req, res) => {
  const id = Number(req.params.id)
  const reservation = reservations.find(reservation => reservation.id === id)
  if (!reservation) return res.status(404).json({ error: true, message: 'Reservation not found' })
  const data = reservationFields(req.body)
  // Le contrôle ignore la réservation modifiée : garder son créneau est autorisé.
  if (hasConflict(data, id)) {
    return res.status(409).json({ error: true, message: 'This room is already reserved for this date and time slot' })
  }
  Object.assign(reservation, data)
  res.json(reservation)
})

router.delete('/api/reservations/:id', (req, res) => {
  const id = Number(req.params.id)
  const index = reservations.findIndex(reservation => reservation.id === id)
  if (index === -1) {
    return res.status(404).json({ error: true, message: 'Reservation not found' })
  }
  reservations.splice(index, 1)
  res.status(204).end()
})

export default router

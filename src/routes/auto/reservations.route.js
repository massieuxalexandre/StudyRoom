import { Router } from 'express'
import { rooms, students, reservations } from '../../data.js'

const router = Router()
const timeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']
let nextId = 1

router.get('/api/reservations', (_req, res) => res.json(reservations))

router.post('/api/reservations', (req, res) => {
  for (const value of [req.body.roomId, req.body.studentId]) {
    if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
      return res.status(400).json({ error: true, message: 'Expected a positive integer ID' })
    }
  }
  const roomId = Number(req.body.roomId)
  const studentId = Number(req.body.studentId)
  const date = req.body.date
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: true, message: 'date must use YYYY-MM-DD' })
  }
  const parsedDate = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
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
  if (reservations.some(reservation => reservation.roomId === roomId && reservation.date === date && reservation.timeSlot === timeSlot)) {
    return res.status(409).json({ error: true, message: 'This room is already reserved for this date and time slot' })
  }
  const reservation = { id: nextId++, roomId, studentId, date, timeSlot }
  reservations.push(reservation)
  res.status(201).json(reservation)
})

router.delete('/api/reservations/:id', (req, res) => {
  if (!/^\d+$/.test(req.params.id) || !Number.isSafeInteger(Number(req.params.id)) || Number(req.params.id) < 1) {
    return res.status(400).json({ error: true, message: 'Expected a positive integer ID' })
  }
  const id = Number(req.params.id)
  const index = reservations.findIndex(reservation => reservation.id === id)
  if (index === -1) {
    return res.status(404).json({ error: true, message: 'Reservation not found' })
  }
  reservations.splice(index, 1)
  res.sendStatus(204)
})

export default router

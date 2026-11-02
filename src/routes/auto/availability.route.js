import { Router } from 'express'
import { rooms, reservations } from '../../data.js'

const router = Router()
const timeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']

router.get('/api/rooms/:roomId/availability', (req, res) => {
  if (!/^\d+$/.test(req.params.roomId) || !Number.isSafeInteger(Number(req.params.roomId)) || Number(req.params.roomId) < 1) {
    return res.status(400).json({ error: true, message: 'Expected a positive integer ID' })
  }
  const roomId = Number(req.params.roomId)
  const date = req.query.date
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: true, message: 'date must use YYYY-MM-DD' })
  }
  const parsedDate = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    return res.status(400).json({ error: true, message: 'Invalid date' })
  }
  if (!rooms.some(room => room.id === roomId)) {
    return res.status(404).json({ error: true, message: 'Room not found' })
  }
  res.json(timeSlots.map(timeSlot => ({
    timeSlot,
    available: !reservations.some(reservation => reservation.roomId === roomId && reservation.date === date && reservation.timeSlot === timeSlot)
  })))
})

export default router

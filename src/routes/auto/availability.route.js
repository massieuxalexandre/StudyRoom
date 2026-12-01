import { Router } from 'express'
import { rooms, reservations } from '../../data.js'
import { isPositiveId, isValidDate, timeSlots } from '../../utils/validation.js'

const router = Router()

router.get('/api/rooms/:roomId/availability', (req, res) => {
  if (!isPositiveId(req.params.roomId)) {
    return res.status(400).json({ error: true, message: 'Expected a positive integer ID' })
  }
  const roomId = Number(req.params.roomId)
  const date = req.query.date
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: true, message: 'date must use YYYY-MM-DD' })
  }
  if (!isValidDate(date)) {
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

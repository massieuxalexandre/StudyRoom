import { Router } from 'express'
import { rooms, reservations, timeSlots } from '../../data.js'
import { findResource, validDate } from '../../utils/validation.js'

const router = Router()

router.get('/api/rooms/:roomId/availability', (req, res) => {
  const { id: roomId } = findResource(rooms, req.params.roomId, 'Room')
  const date = validDate(req.query.date)
  res.json(timeSlots.map(timeSlot => ({
    timeSlot,
    available: !reservations.some(reservation => reservation.roomId === roomId && reservation.date === date && reservation.timeSlot === timeSlot)
  })))
})

export default router

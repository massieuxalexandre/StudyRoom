import { Router } from 'express'
import { authenticate, requireAdmin } from '../../middleware/auth.js'
import { getRoom } from '../../services/catalog.js'
import { listAvailability, updateAvailability } from '../../services/availability.js'
import { asyncRoute, httpError } from '../../utils/http.js'
import { positiveId, validDate, slotInput } from '../../utils/validation.js'

const router = Router()
const endpoint = '/api/rooms/:roomId/availability'

router.get(endpoint, authenticate, asyncRoute(async (req, res) => {
  const roomId = positiveId(req.params.roomId, 'roomId')
  const date = req.query.date === undefined ? undefined : validDate(req.query.date)
  await getRoom(roomId)
  res.json(await listAvailability(roomId, date))
}))

router.put(endpoint, authenticate, requireAdmin, asyncRoute(async (req, res) => {
  const roomId = positiveId(req.params.roomId, 'roomId')
  if (!Array.isArray(req.body.timeSlots) || !req.body.timeSlots.length || req.body.timeSlots.length > 100) {
    throw httpError(400, 'timeSlots must contain between 1 and 100 time slots')
  }
  if (req.body.timeSlots.some(slot => !slot || typeof slot !== 'object' || Array.isArray(slot))) {
    throw httpError(400, 'Each time slot must be an object')
  }
  res.json(await updateAvailability(roomId, req.body.timeSlots.map(slotInput)))
}))

export default router

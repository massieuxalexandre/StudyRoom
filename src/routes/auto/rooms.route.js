import { Router } from 'express'
import { pool } from '../../db/pool.js'
import { authenticate, requireAdmin } from '../../middleware/auth.js'
import { getRoom, saveRoom, deleteRoom } from '../../services/catalog.js'
import { asyncRoute } from '../../utils/http.js'
import { positiveId, roomInput } from '../../utils/validation.js'

const router = Router()
router.use('/api/rooms', authenticate)

router.get('/api/rooms', asyncRoute(async (req, res) => {
  const params = []
  let filter = ''
  if (req.query.buildingId !== undefined) {
    filter = ' WHERE buildingId = ?'
    params.push(positiveId(req.query.buildingId, 'buildingId'))
  }
  const [rooms] = await pool.execute(`SELECT * FROM rooms${filter} ORDER BY roomId`, params)
  res.json(rooms)
}))

router.get('/api/rooms/:roomId', asyncRoute(async (req, res) => {
  res.json(await getRoom(positiveId(req.params.roomId, 'roomId')))
}))

router.post('/api/rooms', requireAdmin, asyncRoute(async (req, res) => {
  const room = await saveRoom(null, roomInput(req.body))
  res.location(`/api/rooms/${room.roomId}`).status(201).json(room)
}))

router.put('/api/rooms/:roomId', requireAdmin, asyncRoute(async (req, res) => {
  res.json(await saveRoom(positiveId(req.params.roomId, 'roomId'), roomInput(req.body)))
}))

router.delete('/api/rooms/:roomId', requireAdmin, asyncRoute(async (req, res) => {
  await deleteRoom(positiveId(req.params.roomId, 'roomId'))
  res.sendStatus(204)
}))

export default router

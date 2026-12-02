import { Router } from 'express'
import {
  listRooms,
  getRoomById,
  createRoom,
  updateRoom,
  deleteRoom
} from '../controllers/room.controller.js'
import { getRoomAvailability } from '../controllers/availability.controller.js'
import { validateObjectIdParam } from '../utils/validation.js'

const router = Router()

router.param('id', validateObjectIdParam('id'))
router.param('roomId', validateObjectIdParam('roomId'))

router.get('/', listRooms)
router.get('/:roomId/availability', getRoomAvailability)
router.get('/:id', getRoomById)
router.post('/', createRoom)
router.put('/:id', updateRoom)
router.delete('/:id', deleteRoom)

export default router

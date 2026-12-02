import { Router } from 'express'
import { requireStudent } from '../controllers/auth.controller.js'
import {
  listReservations,
  getReservationById,
  createReservation,
  addReservationParticipant,
  updateReservation,
  deleteReservation
} from '../controllers/reservation.controller.js'
import { validateObjectIdParam } from '../utils/validation.js'

const router = Router()

router.param('id', validateObjectIdParam('id'))

router.get('/', listReservations)
router.get('/:id', getReservationById)
router.post('/', requireStudent, createReservation)
router.post('/:id/join', requireStudent, addReservationParticipant)
router.put('/:id', requireStudent, updateReservation)
router.delete('/:id', requireStudent, deleteReservation)

export default router

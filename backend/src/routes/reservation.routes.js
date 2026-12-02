import { Router } from 'express'
import {
  listReservations,
  getReservationById,
  createReservation,
  joinReservationByCode,
  updateReservation,
  deleteReservation
} from '../controllers/reservation.controller.js'
import { validateObjectIdParam } from '../utils/validation.js'

const router = Router()

router.param('id', validateObjectIdParam('id'))

router.get('/', listReservations)
router.post('/join', joinReservationByCode)
router.get('/:id', getReservationById)
router.post('/', createReservation)
router.put('/:id', updateReservation)
router.delete('/:id', deleteReservation)

export default router

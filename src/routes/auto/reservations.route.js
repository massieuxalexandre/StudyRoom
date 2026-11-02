import { Router } from 'express'
import { authenticate } from '../../middleware/auth.js'
import { listReservations, createReservation, cancelReservation } from '../../services/reservations.js'
import { asyncRoute } from '../../utils/http.js'
import { positiveId } from '../../utils/validation.js'

const router = Router()
router.use('/api/reservations', authenticate)

router.get('/api/reservations', asyncRoute(async (req, res) => {
  res.json(await listReservations(req.user))
}))

router.post('/api/reservations', asyncRoute(async (req, res) => {
  // studentId always comes from the authenticated session, never the request body.
  const reservation = await createReservation(req.user, positiveId(req.body.timeSlotId, 'timeSlotId'))
  res.location(`/api/reservations/${reservation.reservationId}`).status(201).json(reservation)
}))

router.delete('/api/reservations/:reservationId', asyncRoute(async (req, res) => {
  await cancelReservation(req.user, positiveId(req.params.reservationId, 'reservationId'))
  res.sendStatus(204)
}))

export default router

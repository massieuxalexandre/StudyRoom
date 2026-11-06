import { Router } from 'express'
import { reservations } from '../../data.js'
import { findResource, reservationInput, httpError } from '../../utils/validation.js'

const router = Router()
let nextId = 1

router.get('/api/reservations', (_req, res) => res.json(reservations))

router.get('/api/reservations/:id', (req, res) => {
  res.json(findResource(reservations, req.params.id, 'Reservation'))
})

function ensureAvailable (data, currentId) {
  if (reservations.some(reservation => reservation.id !== currentId && reservation.roomId === data.roomId && reservation.date === data.date && reservation.timeSlot === data.timeSlot)) {
    throw httpError(409, 'This room is already reserved for this date and time slot')
  }
}

router.post('/api/reservations', (req, res) => {
  const data = reservationInput(req.body)
  ensureAvailable(data)
  // No await between the availability check and the write: one atomic event-loop turn.
  const reservation = { id: nextId++, ...data }
  reservations.push(reservation)
  res.location(`/api/reservations/${reservation.id}`).status(201).json(reservation)
})

router.put('/api/reservations/:id', (req, res) => {
  const reservation = findResource(reservations, req.params.id, 'Reservation')
  const data = reservationInput(req.body)
  ensureAvailable(data, reservation.id)
  Object.assign(reservation, data)
  res.json(reservation)
})

router.delete('/api/reservations/:id', (req, res) => {
  const reservation = findResource(reservations, req.params.id, 'Reservation')
  reservations.splice(reservations.indexOf(reservation), 1)
  res.sendStatus(204)
})

export default router

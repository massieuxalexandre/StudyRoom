import { Router } from 'express'
import { rooms, reservations } from '../../data.js'
import { findResource, roomInput, httpError } from '../../utils/validation.js'

const router = Router()
let nextId = 1

router.get('/api/rooms', (_req, res) => res.json(rooms))

router.get('/api/rooms/:id', (req, res) => {
  res.json(findResource(rooms, req.params.id, 'Room'))
})

router.post('/api/rooms', (req, res) => {
  const data = roomInput(req.body)
  const room = { id: nextId++, ...data }
  rooms.push(room)
  res.location(`/api/rooms/${room.id}`).status(201).json(room)
})

router.put('/api/rooms/:id', (req, res) => {
  const room = findResource(rooms, req.params.id, 'Room')
  const data = roomInput(req.body)
  Object.assign(room, data)
  res.json(room)
})

router.delete('/api/rooms/:id', (req, res) => {
  const room = findResource(rooms, req.params.id, 'Room')
  if (reservations.some(reservation => reservation.roomId === room.id)) {
    throw httpError(409, 'Cancel this room\'s reservations before deleting it')
  }
  rooms.splice(rooms.indexOf(room), 1)
  res.sendStatus(204)
})

export default router

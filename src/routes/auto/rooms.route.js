import { Router } from 'express'
import { rooms, reservations } from '../../data.js'
import { validateId } from '../../utils/validation.js'

const router = Router()
let nextId = 1
router.param('id', validateId)

router.get('/api/rooms', (_req, res) => res.json(rooms))

router.get('/api/rooms/:id', (req, res) => {
  const room = rooms.find(room => room.id === Number(req.params.id))
  if (!room) return res.status(404).json({ error: true, message: 'Room not found' })
  res.json(room)
})

// Même validation pour la création et la modification complète d'une salle.
function validateRoom (req, res, next) {
  if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 120) {
    return res.status(400).json({ error: true, message: 'name must contain between 1 and 120 characters' })
  }
  const capacity = req.body.capacity
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) {
    return res.status(400).json({ error: true, message: 'capacity must be an integer between 1 and 1000' })
  }
  next()
}

router.post('/api/rooms', validateRoom, (req, res) => {
  const room = { id: nextId++, name: req.body.name.trim(), capacity: req.body.capacity }
  rooms.push(room)
  res.status(201).json(room)
})

router.put('/api/rooms/:id', validateRoom, (req, res) => {
  const room = rooms.find(room => room.id === Number(req.params.id))
  if (!room) return res.status(404).json({ error: true, message: 'Room not found' })
  // On copie uniquement les champs autorisés : id reste inchangé.
  room.name = req.body.name.trim()
  room.capacity = req.body.capacity
  res.json(room)
})

router.delete('/api/rooms/:id', (req, res) => {
  const id = Number(req.params.id)
  const index = rooms.findIndex(room => room.id === id)
  if (index === -1) return res.status(404).json({ error: true, message: 'Room not found' })
  if (reservations.some(reservation => reservation.roomId === id)) {
    return res.status(409).json({ error: true, message: 'Cancel this room\'s reservations before deleting it' })
  }
  rooms.splice(index, 1)
  res.status(204).end()
})

export default router

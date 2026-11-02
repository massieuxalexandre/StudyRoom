import { Router } from 'express'
import { rooms } from '../../data.js'

const router = Router()
let nextId = 1

router.get('/api/rooms', (_req, res) => res.json(rooms))

router.post('/api/rooms', (req, res) => {
  if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > 120) {
    return res.status(400).json({ error: true, message: 'name must contain between 1 and 120 characters' })
  }
  const name = req.body.name.trim()
  const capacity = req.body.capacity
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) {
    return res.status(400).json({ error: true, message: 'capacity must be an integer between 1 and 1000' })
  }
  const room = { id: nextId++, name, capacity }
  rooms.push(room)
  res.status(201).json(room)
})

export default router

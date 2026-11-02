import { Router } from 'express'
import { students } from '../../data.js'

const router = Router()
let nextId = 1

router.get('/api/students', (_req, res) => res.json(students))

router.post('/api/students', (req, res) => {
  for (const field of ['name', 'email']) {
    const value = req.body[field]
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 120) {
      return res.status(400).json({ error: true, message: `${field} must contain between 1 and 120 characters` })
    }
  }
  const name = req.body.name.trim()
  const email = req.body.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: true, message: 'Invalid email' })
  }
  const student = { id: nextId++, name, email }
  students.push(student)
  res.status(201).json(student)
})

export default router

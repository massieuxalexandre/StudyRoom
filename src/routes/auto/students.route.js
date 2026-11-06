import { Router } from 'express'
import { students, reservations } from '../../data.js'
import { validateId } from '../../utils/validation.js'

const router = Router()
let nextId = 1
router.param('id', validateId)

router.get('/api/students', (_req, res) => res.json(students))

router.get('/api/students/:id', (req, res) => {
  const student = students.find(student => student.id === Number(req.params.id))
  if (!student) return res.status(404).json({ error: true, message: 'Student not found' })
  res.json(student)
})

function validateStudent (req, res, next) {
  for (const field of ['name', 'email']) {
    const value = req.body[field]
    if (typeof value !== 'string' || !value.trim() || value.trim().length > 120) {
      return res.status(400).json({ error: true, message: `${field} must contain between 1 and 120 characters` })
    }
  }
  const email = req.body.email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: true, message: 'Invalid email' })
  }
  next()
}

router.post('/api/students', validateStudent, (req, res) => {
  const student = { id: nextId++, name: req.body.name.trim(), email: req.body.email.trim().toLowerCase() }
  students.push(student)
  res.status(201).json(student)
})

router.put('/api/students/:id', validateStudent, (req, res) => {
  const student = students.find(student => student.id === Number(req.params.id))
  if (!student) return res.status(404).json({ error: true, message: 'Student not found' })
  student.name = req.body.name.trim()
  student.email = req.body.email.trim().toLowerCase()
  res.json(student)
})

router.delete('/api/students/:id', (req, res) => {
  const id = Number(req.params.id)
  const index = students.findIndex(student => student.id === id)
  if (index === -1) return res.status(404).json({ error: true, message: 'Student not found' })
  if (reservations.some(reservation => reservation.studentId === id)) {
    return res.status(409).json({ error: true, message: 'Cancel this student\'s reservations before deleting them' })
  }
  students.splice(index, 1)
  res.status(204).end()
})

export default router

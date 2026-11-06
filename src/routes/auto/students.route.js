import { Router } from 'express'
import { students, reservations } from '../../data.js'
import { findResource, studentInput, httpError } from '../../utils/validation.js'

const router = Router()
let nextId = 1

router.get('/api/students', (_req, res) => res.json(students))

router.get('/api/students/:id', (req, res) => {
  res.json(findResource(students, req.params.id, 'Student'))
})

function ensureUniqueEmail (email, currentId) {
  if (students.some(student => student.email === email && student.id !== currentId)) {
    throw httpError(409, 'This email is already used by another student')
  }
}

router.post('/api/students', (req, res) => {
  const data = studentInput(req.body)
  ensureUniqueEmail(data.email)
  const student = { id: nextId++, ...data }
  students.push(student)
  res.location(`/api/students/${student.id}`).status(201).json(student)
})

router.put('/api/students/:id', (req, res) => {
  const student = findResource(students, req.params.id, 'Student')
  const data = studentInput(req.body)
  ensureUniqueEmail(data.email, student.id)
  Object.assign(student, data)
  res.json(student)
})

router.delete('/api/students/:id', (req, res) => {
  const student = findResource(students, req.params.id, 'Student')
  if (reservations.some(reservation => reservation.studentId === student.id)) {
    throw httpError(409, 'Cancel this student\'s reservations before deleting them')
  }
  students.splice(students.indexOf(student), 1)
  res.sendStatus(204)
})

export default router

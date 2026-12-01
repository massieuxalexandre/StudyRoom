import request from 'supertest'
import app from '../../src/app.js'
import { rooms, students, reservations } from '../../src/data.js'

export const api = request(app)

export function resetData () {
  rooms.length = 0
  students.length = 0
  reservations.length = 0
}

export async function createRoom (changes = {}) {
  const response = await api.post('/api/rooms').send({ name: 'Salle A', capacity: 6, ...changes }).expect(201)
  return response.body
}

export async function createStudent (changes = {}) {
  const response = await api.post('/api/students').send({ name: 'Alice', email: 'alice@example.com', ...changes }).expect(201)
  return response.body
}

export async function createReservation (roomId, studentId, changes = {}) {
  const response = await api.post('/api/reservations').send({
    roomId, studentId, date: '2027-01-15', timeSlot: '09:00', ...changes
  }).expect(201)
  return response.body
}

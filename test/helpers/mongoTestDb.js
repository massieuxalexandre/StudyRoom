import mongoose from 'mongoose'
import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { beforeAll, beforeEach, afterAll, expect } from 'vitest'
import app from '../../src/app.js'
import Room from '../../src/models/room.model.js'
import Student from '../../src/models/student.model.js'
import Reservation from '../../src/models/reservation.model.js'
import Session from '../../src/models/session.model.js'

export function setupTestDb () {
  let mongoServer

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create()
    await mongoose.connect(mongoServer.getUri())
    await Promise.all([
      Room.syncIndexes(),
      Student.syncIndexes(),
      Reservation.syncIndexes()
    ])
  })

  beforeEach(async () => {
    await Promise.all([
      Reservation.deleteMany({}),
      Session.deleteMany({}),
      Room.deleteMany({}),
      Student.deleteMany({})
    ])
  })

  afterAll(async () => {
    await mongoose.disconnect()
    if (mongoServer) {
      await mongoServer.stop()
    }
  })
}

export async function createRoom (overrides = {}) {
  const res = await request(app)
    .post('/api/rooms')
    .send({ name: 'Salle A', capacity: 8, ...overrides })
  expect(res.status).toBe(201)
  return res.body
}

export async function createStudent (overrides = {}) {
  const res = await request(app)
    .post('/api/students')
    .send({ name: 'Alice Martin', email: 'alice.martin@edu.devinci.fr', ...overrides })
  expect(res.status).toBe(201)
  return res.body
}

export async function createReservation (overrides = {}) {
  const student = await Student.findById(overrides.studentId).select('email').lean()
  const agent = await loginStudent(student)
  const res = await agent
    .post('/api/reservations')
    .send({ date: '2027-05-12', timeSlot: '09:00', ...overrides })
  expect(res.status).toBe(201)
  return res.body
}

export async function loginStudent (student) {
  const agent = request.agent(app)
  const res = await agent.post('/api/auth/login').send({ email: student.email, password: '1234' })
  expect(res.status).toBe(200)
  return agent
}

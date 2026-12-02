import mongoose from 'mongoose'
import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { beforeAll, beforeEach, afterAll, expect } from 'vitest'
import app from '../../src/app.js'
import Room from '../../src/models/room.model.js'
import Student from '../../src/models/student.model.js'
import Reservation from '../../src/models/reservation.model.js'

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
    .send({ name: 'Alice Martin', email: 'alice@esilv.fr', ...overrides })
  expect(res.status).toBe(201)
  return res.body
}

export async function createReservation (overrides = {}) {
  const res = await request(app)
    .post('/api/reservations')
    .send({ date: '2027-05-12', timeSlot: '09:00', ...overrides })
  expect(res.status).toBe(201)
  return res.body
}

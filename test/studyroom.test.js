import { beforeAll, beforeEach, afterAll, describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { pool } from '../src/db/pool.js'
import { config } from '../src/config.js'
import { initializeDatabase, seedDatabase } from '../scripts/database.js'
import { hashToken } from '../src/services/passwords.js'

let student
let otherStudent
let admin
let slot
const room = { name: 'Salle B201', capacity: 8, floor: 2, buildingId: 1 }
const authorization = user => ({ Authorization: `Bearer ${user.token}` })
const api = (method, path, user = student) => request(app)[method](path).set(authorization(user))
const reserve = (user = student) => api('post', '/api/reservations', user).send({ timeSlotId: slot.timeSlotId })
const availability = () => api('get', '/api/rooms/1/availability')
const newSlot = (overrides = {}) => ({ date: slot.date, startTime: '14:00', endTime: '15:00', available: true, ...overrides })
const updateSlots = slots => api('put', '/api/rooms/1/availability', admin).send({ timeSlots: slots })

async function login (email, password = 'StudentDemo123!') {
  const response = await request(app).post('/api/auth/login').send({ email, password })
  expect(response.status).toBe(200)
  return response.body
}

beforeAll(async () => {
  if (!config.database.database.endsWith('_test')) throw new Error('Tests must use a database ending in _test')
  await initializeDatabase()
})

beforeEach(async () => {
  // Only the isolated test database is cleared, in foreign-key order.
  for (const table of ['sessions', 'reservations', 'time_slots', 'rooms', 'buildings', 'schools', 'users']) {
    await pool.query(`DELETE FROM ${table}`)
  }
  await seedDatabase()
  student = await login('alice@studyroom.local')
  otherStudent = await login('bob@studyroom.local')
  admin = await login('admin@studyroom.local', 'AdminDemo123!')
  const [slots] = await pool.query('SELECT * FROM time_slots WHERE roomId = 1 ORDER BY startTime')
  slot = slots[0]
})

afterAll(async () => {
  await pool.end()
})

describe('Authentication and access control', () => {
  it('returns a public user and stores only hashed passwords and tokens', async () => {
    expect(student.user.role).toBe('student')
    expect(student.user).not.toHaveProperty('passwordHash')
    expect(student.token).toMatch(/^[a-f0-9]{64}$/)
    const [[user]] = await pool.query('SELECT passwordHash FROM users WHERE userId = ?', [student.user.userId])
    expect(user.passwordHash).toMatch(/^scrypt:/)
    const [[session]] = await pool.query('SELECT tokenHash FROM sessions WHERE userId = ?', [student.user.userId])
    expect(session.tokenHash).toBe(hashToken(student.token))
  })

  it.each([
    { email: 'unknown@studyroom.local', password: 'StudentDemo123!' },
    { email: 'alice@studyroom.local', password: 'wrong' },
    { email: 'alice@studyroom.local', password: ' StudentDemo123!' }
  ])('rejects invalid credentials', async credentials => {
    const result = await request(app).post('/api/auth/login').send(credentials)
    expect(result.status).toBe(401)
  })

  it('normalizes email addresses', async () => {
    expect((await login(' ALICE@STUDYROOM.LOCAL ')).user.userId).toBe(student.user.userId)
  })

  it('validates missing fields and JSON syntax', async () => {
    expect((await request(app).post('/api/auth/login')).status).toBe(400)
    expect((await request(app).post('/api/auth/login').send({ email: 'alice@studyroom.local' })).status).toBe(400)
    const malformed = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{')
    expect(malformed.status).toBe(400)
  })

  it('rejects missing, malformed, unknown and expired sessions', async () => {
    expect((await request(app).get('/api/rooms')).status).toBe(401)
    expect((await request(app).get('/api/schools').set('Authorization', 'Basic abc')).status).toBe(401)
    expect((await request(app).get('/api/reservations').set('Authorization', `Bearer ${'a'.repeat(64)}`)).status).toBe(401)
    await pool.execute('UPDATE sessions SET expiresAt = UTC_TIMESTAMP() - INTERVAL 1 SECOND WHERE tokenHash = ?', [hashToken(student.token)])
    expect((await api('get', '/api/rooms')).status).toBe(401)
  })

  it('revokes a session on logout', async () => {
    expect((await api('post', '/api/auth/logout')).status).toBe(204)
    expect((await api('get', '/api/rooms')).status).toBe(401)
  })

  it.each([
    ['post', '/api/rooms', room],
    ['put', '/api/rooms/1', room],
    ['delete', '/api/rooms/1', {}],
    ['put', '/api/rooms/1/availability', { timeSlots: [] }]
  ])('denies student access to %s %s', async (method, path, body) => {
    expect((await api(method, path).send(body)).status).toBe(403)
  })
})

describe('Schools, buildings and rooms', () => {
  it('browses schools, buildings and rooms', async () => {
    expect((await api('get', '/api/schools')).body[0].schoolId).toBe(1)
    expect((await api('get', '/api/schools/1/buildings')).body[0].schoolId).toBe(1)
    expect((await api('get', '/api/rooms')).body).toHaveLength(2)
    expect((await api('get', '/api/rooms?buildingId=1')).body).toHaveLength(2)
    expect((await api('get', '/api/rooms?buildingId=99')).body).toEqual([])
    expect((await api('get', '/api/rooms/1')).body.name).toBe('Salle A101')
  })

  it('creates, updates and deletes a room and its unreserved slots', async () => {
    const created = await api('post', '/api/rooms', admin).send(room)
    expect(created.status).toBe(201)
    expect(created.headers.location).toBe(`/api/rooms/${created.body.roomId}`)
    const path = `/api/rooms/${created.body.roomId}`
    const updated = await api('put', path, admin).send({ ...room, capacity: 10, floor: 0 })
    expect(updated.status).toBe(200)
    expect(updated.body.capacity).toBe(10)
    await api('put', `${path}/availability`, admin).send({ timeSlots: [newSlot()] }).expect(200)
    expect((await api('delete', path, admin)).status).toBe(204)
    expect((await api('get', path)).status).toBe(404)
  })

  it('rejects nonexistent school, building and room references', async () => {
    expect((await api('get', '/api/schools/999/buildings')).status).toBe(404)
    expect((await api('post', '/api/rooms', admin).send({ ...room, buildingId: 999 })).status).toBe(404)
    expect((await api('put', '/api/rooms/999', admin).send(room)).status).toBe(404)
    expect((await api('delete', '/api/rooms/999', admin)).status).toBe(404)
  })

  it.each([
    { name: '' }, { name: 'x'.repeat(121) }, { capacity: 0 }, { capacity: '8' },
    { floor: 1.5 }, { buildingId: 0 }, { buildingId: [1] }, { buildingId: '1 OR 1=1' }
  ])('rejects invalid room data %j', async invalid => {
    expect((await api('post', '/api/rooms', admin).send({ ...room, ...invalid })).status).toBe(400)
  })

  it.each(['/api/rooms/nope', '/api/rooms/0', '/api/rooms/4294967296', '/api/rooms?buildingId=-1'])('rejects malformed identifiers', async path => {
    expect((await api('get', path)).status).toBe(400)
  })

  it('preserves rooms that have reservation history', async () => {
    const booking = await reserve()
    expect((await api('delete', '/api/rooms/1', admin)).status).toBe(409)
    await api('delete', `/api/reservations/${booking.body.reservationId}`).expect(204)
    expect((await api('delete', '/api/rooms/1', admin)).status).toBe(409)
  })
})

describe('Availability', () => {
  it('lists availability by room and date', async () => {
    const result = await availability()
    expect(result.status).toBe(200)
    expect(result.body).toHaveLength(3)
    expect(result.body[0].available).toBe(true)
    expect((await api('get', `/api/rooms/1/availability?date=${slot.date}`)).body).toHaveLength(3)
    expect((await api('get', '/api/rooms/1/availability?date=2099-01-01')).body).toEqual([])
    expect((await api('get', '/api/rooms/999/availability')).status).toBe(404)
  })

  it('adds adjacent slots and updates an existing slot', async () => {
    const added = await updateSlots([newSlot(), newSlot({ startTime: '15:00', endTime: '16:00' })])
    expect(added.status).toBe(200)
    expect(added.body).toHaveLength(5)
    expect((await updateSlots([newSlot({ timeSlotId: slot.timeSlotId, startTime: '09:00', endTime: '10:00', available: false })])).status).toBe(200)
    const current = (await availability()).body.find(item => item.timeSlotId === slot.timeSlotId)
    expect(current.available).toBe(false)
  })

  it('rejects overlapping slots and rolls back the whole batch', async () => {
    const result = await updateSlots([newSlot(), newSlot({ startTime: '09:30', endTime: '10:30' })])
    expect(result.status).toBe(409)
    expect((await availability()).body).toHaveLength(3)
  })

  it('rejects slots from another room or nonexistent slots', async () => {
    expect((await updateSlots([newSlot({ timeSlotId: 4294967295 })])).status).toBe(404)
    expect((await api('put', '/api/rooms/2/availability', admin).send({ timeSlots: [newSlot({ timeSlotId: slot.timeSlotId })] })).status).toBe(404)
  })

  it.each([
    { timeSlots: [] }, {}, { timeSlots: [null] }, { timeSlots: [3] },
    { timeSlots: [new Array(0)] }, { timeSlots: Array(101).fill({}) }
  ])('rejects invalid batches', async body => {
    expect((await api('put', '/api/rooms/1/availability', admin).send(body)).status).toBe(400)
  })

  it.each([
    { date: '2026-02-30' }, { date: '2026-13-01' }, { date: '01/01/2027' },
    { startTime: '25:00' }, { startTime: ['14:00'] }, { endTime: '13:00' }, { available: 'true' }
  ])('rejects invalid slot fields %j', async overrides => {
    expect((await updateSlots([newSlot(overrides)])).status).toBe(400)
  })

  it('rejects invalid date filters', async () => {
    expect((await api('get', '/api/rooms/1/availability?date=bad')).status).toBe(400)
  })

  it('prevents changes to reserved slots and disabled-slot bookings', async () => {
    await reserve().expect(201)
    expect((await updateSlots([newSlot({ timeSlotId: slot.timeSlotId })])).status).toBe(409)
    const [, second] = (await availability()).body
    await updateSlots([newSlot({ timeSlotId: second.timeSlotId, startTime: '10:00', endTime: '11:00', available: false })]).expect(200)
    expect((await api('post', '/api/reservations').send({ timeSlotId: second.timeSlotId })).status).toBe(409)
  })
})

describe('Reservations', () => {
  it('books, lists, cancels and rebooks a slot while keeping history', async () => {
    const created = await reserve()
    expect(created.status).toBe(201)
    expect(created.body.status).toBe('active')
    expect(created.body.studentId).toBe(student.user.userId)
    expect((await availability()).body[0].available).toBe(false)
    expect((await api('get', '/api/reservations')).body).toHaveLength(1)
    expect((await api('get', '/api/reservations', otherStudent)).body).toEqual([])
    expect((await api('get', '/api/reservations', admin)).body).toHaveLength(1)
    const path = `/api/reservations/${created.body.reservationId}`
    expect((await api('delete', path)).status).toBe(204)
    expect((await api('delete', path)).status).toBe(204)
    expect((await availability()).body[0].available).toBe(true)
    expect((await api('get', '/api/reservations')).body[0].status).toBe('cancelled')
    expect((await reserve(otherStudent)).status).toBe(201)
  })

  it('permits exactly one concurrent booking for a slot', async () => {
    const results = await Promise.all([reserve(), reserve(otherStudent)])
    expect(results.map(result => result.status).sort()).toEqual([201, 409])
    const [[count]] = await pool.execute("SELECT COUNT(*) AS total FROM reservations WHERE timeSlotId = ? AND status = 'active'", [slot.timeSlotId])
    expect(count.total).toBe(1)
  })

  it('enforces uniqueness in MySQL even outside the API', async () => {
    await reserve().expect(201)
    await expect(pool.execute('INSERT INTO reservations (studentId, timeSlotId) VALUES (?, ?)', [otherStudent.user.userId, slot.timeSlotId])).rejects.toHaveProperty('code', 'ER_DUP_ENTRY')
  })

  it('uses the authenticated student rather than a supplied studentId', async () => {
    const result = await api('post', '/api/reservations').send({ timeSlotId: slot.timeSlotId, studentId: otherStudent.user.userId })
    expect(result.status).toBe(201)
    expect(result.body.studentId).toBe(student.user.userId)
  })

  it('denies cancellation by another student or an administrator', async () => {
    const created = await reserve()
    for (const user of [otherStudent, admin]) {
      expect((await api('delete', `/api/reservations/${created.body.reservationId}`, user)).status).toBe(403)
    }
    expect((await availability()).body[0].available).toBe(false)
  })

  it('rejects administrator bookings, missing slots and invalid identifiers', async () => {
    expect((await reserve(admin)).status).toBe(403)
    expect((await api('post', '/api/reservations').send({ timeSlotId: 4294967295 })).status).toBe(404)
    expect((await api('post', '/api/reservations').send({})).status).toBe(400)
    expect((await api('delete', '/api/reservations/4294967295')).status).toBe(404)
    expect((await api('delete', '/api/reservations/nope')).status).toBe(400)
  })

  it('rejects past bookings', async () => {
    await pool.execute("UPDATE time_slots SET date = '2020-01-01' WHERE timeSlotId = ?", [slot.timeSlotId])
    expect((await reserve()).status).toBe(400)
  })

  it('preserves cancelled reservation times while allowing a slot to be disabled', async () => {
    const booking = await reserve()
    await api('delete', `/api/reservations/${booking.body.reservationId}`).expect(204)
    expect((await updateSlots([newSlot({ timeSlotId: slot.timeSlotId })])).status).toBe(409)
    const result = await updateSlots([newSlot({ timeSlotId: slot.timeSlotId, startTime: '09:00', endTime: '10:00', available: false })])
    expect(result.status).toBe(200)
    expect((await reserve()).status).toBe(409)
  })
})

describe('HTTP errors and compatibility', () => {
  it('keeps the root and existing technical endpoints', async () => {
    expect((await request(app).get('/')).body.message).toBe('StudyRoom API')
    expect((await request(app).get('/unknown')).status).toBe(404)
    const result = await request(app).get('/boom')
    expect(result.status).toBe(500)
    expect(result.body.message).toBe('Internal Server Error')
  })

  it('seeds demo data idempotently', async () => {
    await seedDatabase()
    expect((await api('get', '/api/rooms')).body).toHaveLength(2)
    expect((await availability()).body).toHaveLength(3)
    expect((await login('alice@studyroom.local')).user.userId).toBe(student.user.userId)
  })
})

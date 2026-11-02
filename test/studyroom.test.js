import { beforeEach, describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { rooms, students, reservations } from '../src/data.js'

const api = request(app)
const date = '2027-01-15'
const missingId = 999999
let roomId
let studentId
const booking = (changes = {}) => ({ roomId, studentId, date, timeSlot: '09:00', ...changes })
const availability = () => api.get(`/api/rooms/${roomId}/availability?date=${date}`)

beforeEach(async () => {
  rooms.length = 0
  students.length = 0
  reservations.length = 0
  const room = await api.post('/api/rooms').send({ name: 'Salle A101', capacity: 6 }).expect(201)
  const student = await api.post('/api/students').send({ name: 'Alice', email: 'alice@example.com' }).expect(201)
  roomId = room.body.id
  studentId = student.body.id
})

describe('Rooms', () => {
  it('creates a room and returns it through GET', async () => {
    const result = await api.get('/api/rooms').expect(200)
    expect(result.body).toEqual([{ id: roomId, name: 'Salle A101', capacity: 6 }])
    expect(rooms).toHaveLength(1)
  })
  it.each([
    {}, { name: '', capacity: 6 }, { name: 123, capacity: 6 },
    { name: 'x'.repeat(121), capacity: 6 }, { name: 'A', capacity: 0 },
    { name: 'A', capacity: 1001 }, { name: 'A', capacity: '6' }, { name: 'A', capacity: 1.5 }
  ])('rejects invalid room data: %j', async body => {
    await api.post('/api/rooms').send(body).expect(400)
  })
})

describe('Students', () => {
  it('creates and lists students, trimming names and normalizing emails', async () => {
    const created = await api.post('/api/students').send({ name: ' Bob ', email: ' BOB@EXAMPLE.COM ' }).expect(201)
    expect(created.body).toMatchObject({ name: 'Bob', email: 'bob@example.com' })
    const result = await api.get('/api/students').expect(200)
    expect(result.body).toHaveLength(2)
    expect(result.body[0].id).toBe(studentId)
  })
  it.each([{}, { name: 'Bob' }, { name: 'Bob', email: 'invalid' }])('rejects invalid students: %j', async body => {
    await api.post('/api/students').send(body).expect(400)
  })
})

describe('Reservations and availability', () => {
  it('books, lists and cancels a reservation, releasing its slot', async () => {
    expect((await availability()).body.every(slot => slot.available)).toBe(true)
    const created = await api.post('/api/reservations').send(booking()).expect(201)
    expect(created.body).toMatchObject(booking())
    const list = await api.get('/api/reservations').expect(200)
    expect(list.body).toEqual([created.body])
    expect((await availability()).body[0]).toEqual({ timeSlot: '09:00', available: false })
    await api.delete(`/api/reservations/${created.body.id}`).expect(204)
    expect((await availability()).body[0].available).toBe(true)
    expect((await api.get('/api/reservations')).body).toEqual([])
  })
  it('allows exactly one of two concurrent bookings and returns 409 for the other', async () => {
    const results = await Promise.all([
      api.post('/api/reservations').send(booking()),
      api.post('/api/reservations').send(booking())
    ])
    expect(results.map(result => result.status).sort()).toEqual([201, 409])
    expect(reservations).toHaveLength(1)
  })
  it('keeps dates and rooms independent', async () => {
    await api.post('/api/reservations').send(booking()).expect(201)
    await api.post('/api/reservations').send(booking({ date: '2027-01-16' })).expect(201)
    const room = await api.post('/api/rooms').send({ name: 'B', capacity: 8 }).expect(201)
    await api.post('/api/reservations').send(booking({ roomId: room.body.id })).expect(201)
    expect((await availability()).body.filter(slot => !slot.available)).toHaveLength(1)
  })
  it.each([
    { roomId: 'invalid' }, { studentId: 0 }, { date: '15/01/2027' },
    { date: '2027-02-30' }, { date: '2027-99-99' }, { timeSlot: '09:30' }, { timeSlot: null }
  ])('rejects invalid reservations: %j', async changes => {
    await api.post('/api/reservations').send(booking(changes)).expect(400)
  })
  it('validates missing JSON bodies and malformed JSON', async () => {
    await api.post('/api/rooms').expect(400)
    await api.post('/api/reservations').expect(400)
    await api.post('/api/rooms').set('Content-Type', 'application/json').send('{').expect(400)
  })
  it('returns 404 for missing rooms, students and reservations', async () => {
    await api.post('/api/reservations').send(booking({ roomId: missingId })).expect(404)
    await api.post('/api/reservations').send(booking({ studentId: missingId })).expect(404)
    await api.delete(`/api/reservations/${missingId}`).expect(404)
    await api.get(`/api/rooms/${missingId}/availability?date=${date}`).expect(404)
  })
  it('validates availability parameters and cancellation IDs', async () => {
    await api.get(`/api/rooms/${roomId}/availability`).expect(400)
    await api.get(`/api/rooms/invalid/availability?date=${date}`).expect(400)
    await api.delete('/api/reservations/invalid').expect(400)
  })
})

it('returns the application name and handles unknown routes', async () => {
  expect((await api.get('/')).body.message).toBe('StudyRoom API')
  await api.get('/unknown').expect(404)
})

import { beforeEach, describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { rooms, students, reservations } from '../src/data.js'

const api = request(app)
const date = '2027-01-15'
let roomId
let studentId
const booking = (changes = {}) => ({ roomId, studentId, date, timeSlot: '09:00', ...changes })
const availability = id => api.get(`/api/rooms/${id}/availability?date=${date}`)

beforeEach(async () => {
  rooms.length = 0
  students.length = 0
  reservations.length = 0
  roomId = (await api.post('/api/rooms').send({ name: 'A101', capacity: 6 }).expect(201)).body.id
  studentId = (await api.post('/api/students').send({ name: 'Alice', email: 'alice@example.com' }).expect(201)).body.id
})

const entities = [
  ['rooms', () => ({ name: 'B201', capacity: 12 }), () => ({ name: 'B202', capacity: 8 })],
  ['students', () => ({ name: 'Bob', email: 'bob@example.com' }), () => ({ name: 'Robert', email: 'robert@example.com' })],
  ['reservations', () => booking(), () => booking({ timeSlot: '10:00' })]
]

describe.each(entities)('Full CRUD /api/%s', (entity, createBody, updateBody) => {
  it('creates, retrieves, lists, replaces and deletes the same resource', async () => {
    const base = `/api/${entity}`
    const created = await api.post(base).send(createBody()).expect(201)
    const path = `${base}/${created.body.id}`
    expect(created.headers.location).toBe(path)
    expect((await api.get(path).expect(200)).body).toEqual(created.body)
    expect((await api.get(base).expect(200)).body).toContainEqual(created.body)
    const replacement = updateBody()
    const changed = await api.put(path).send({ ...replacement, id: 1, extra: 'ignored' }).expect(200)
    expect(changed.body).toEqual({ id: created.body.id, ...replacement })
    expect((await api.get(path)).body).toEqual(changed.body)
    expect((await api.get(base)).body).toContainEqual(changed.body)
    const deleted = await api.delete(path).expect(204)
    expect(deleted.text).toBe('')
    await api.get(path).expect(404)
    await api.put(path).send(replacement).expect(404)
    await api.delete(path).expect(404)
    expect((await api.get(base)).body.some(item => item.id === created.body.id)).toBe(false)
  })

  it('does not reuse an identifier after deleting an item', async () => {
    const base = `/api/${entity}`
    const first = await api.post(base).send(createBody()).expect(201)
    const second = await api.post(base).send(updateBody()).expect(201)
    await api.delete(`${base}/${first.body.id}`).expect(204)
    const third = await api.post(base).send(createBody()).expect(201)
    expect(third.body.id).toBeGreaterThan(second.body.id)
    expect((await api.get(`${base}/${second.body.id}`)).body).toEqual(second.body)
  })

  it.each(['invalid', '0', '-1', '1.5', '9007199254740992'])('rejects invalid path ID %s', async id => {
    const path = `/api/${entity}/${id}`
    for (const method of ['get', 'put', 'delete']) {
      const result = await api[method](path).send(updateBody()).expect(400)
      expect(result.body.error).toBe(true)
    }
  })

  it('returns 404 for unknown identifiers', async () => {
    const path = `/api/${entity}/999999`
    await api.get(path).expect(404)
    await api.put(path).send(updateBody()).expect(404)
    await api.delete(path).expect(404)
  })

  it('rejects incomplete replacements without altering stored data', async () => {
    const created = await api.post(`/api/${entity}`).send(createBody()).expect(201)
    const path = `/api/${entity}/${created.body.id}`
    await api.put(path).send({}).expect(400)
    await api.put(path).expect(400)
    expect((await api.get(path)).body).toEqual(created.body)
  })
})

describe('Room and student integrity', () => {
  it('requires cancellation before deleting a room or student', async () => {
    const created = await api.post('/api/reservations').send(booking()).expect(201)
    for (const path of [`/api/rooms/${roomId}`, `/api/students/${studentId}`]) {
      await api.delete(path).expect(409)
      await api.get(path).expect(200)
    }
    expect((await api.get(`/api/reservations/${created.body.id}`)).body).toEqual(created.body)
    await api.delete(`/api/reservations/${created.body.id}`).expect(204)
    await api.delete(`/api/rooms/${roomId}`).expect(204)
    await api.delete(`/api/students/${studentId}`).expect(204)
  })

  it('keeps existing reservations linked after renaming a room or student', async () => {
    const created = await api.post('/api/reservations').send(booking()).expect(201)
    await api.put(`/api/rooms/${roomId}`).send({ name: ' Salle renommée ', capacity: 1000 }).expect(200)
    await api.put(`/api/students/${studentId}`).send({ name: ' Alice Martin ', email: ' ALICE@EXAMPLE.COM ' }).expect(200)
    expect((await api.get(`/api/reservations/${created.body.id}`)).body).toEqual(created.body)
    expect((await availability(roomId)).body[0].available).toBe(false)
    expect((await api.get(`/api/students/${studentId}`)).body.email).toBe('alice@example.com')
  })

  it('rejects normalized duplicate emails on creation and update', async () => {
    await api.post('/api/students').send({ name: 'Duplicate', email: ' ALICE@EXAMPLE.COM ' }).expect(409)
    const bob = await api.post('/api/students').send({ name: 'Bob', email: 'bob@example.com' }).expect(201)
    await api.put(`/api/students/${bob.body.id}`).send({ name: 'Robert', email: 'ALICE@EXAMPLE.COM' }).expect(409)
    expect((await api.get(`/api/students/${bob.body.id}`)).body).toEqual(bob.body)
  })

  it.each([
    ['rooms', { name: 'B', capacity: -1 }],
    ['rooms', { name: 'B', capacity: '6' }],
    ['students', { name: 'Bob', email: 'invalid' }],
    ['students', { name: 'Bob', email: 'x'.repeat(121) }]
  ])('rejects invalid replacements for %s', async (entity, body) => {
    const id = entity === 'rooms' ? roomId : studentId
    const path = `/api/${entity}/${id}`
    const original = (await api.get(path)).body
    await api.put(path).send(body).expect(400)
    expect((await api.get(path)).body).toEqual(original)
  })
})

describe('Reservation changes and availability', () => {
  it('moves a reservation and releases its previous slot', async () => {
    const created = await api.post('/api/reservations').send(booking()).expect(201)
    const path = `/api/reservations/${created.body.id}`
    await api.put(path).send(booking({ timeSlot: '10:00' })).expect(200)
    const slots = (await availability(roomId)).body
    expect(slots[0].available).toBe(true)
    expect(slots[1].available).toBe(false)
    await api.put(path).send(booking({ timeSlot: '10:00' })).expect(200)
    await api.post('/api/reservations').send(booking()).expect(201)
    expect(reservations).toHaveLength(2)
  })

  it('can change the room, student and date using existing references', async () => {
    const created = await api.post('/api/reservations').send(booking()).expect(201)
    const room = await api.post('/api/rooms').send({ name: 'B', capacity: 8 }).expect(201)
    const student = await api.post('/api/students').send({ name: 'Bob', email: 'bob@example.com' }).expect(201)
    const replacement = booking({ roomId: room.body.id, studentId: student.body.id, date: '2027-01-16', timeSlot: '16:00' })
    const result = await api.put(`/api/reservations/${created.body.id}`).send(replacement).expect(200)
    expect(result.body).toEqual({ id: created.body.id, ...replacement })
    expect((await availability(roomId)).body.every(slot => slot.available)).toBe(true)
    const target = await api.get(`/api/rooms/${room.body.id}/availability?date=2027-01-16`).expect(200)
    expect(target.body.at(-1).available).toBe(false)
  })

  it('preserves both reservations and their availability when a move conflicts', async () => {
    const first = await api.post('/api/reservations').send(booking()).expect(201)
    const second = await api.post('/api/reservations').send(booking({ timeSlot: '10:00' })).expect(201)
    await api.put(`/api/reservations/${first.body.id}`).send(booking({ timeSlot: '10:00' })).expect(409)
    expect((await api.get('/api/reservations')).body).toEqual([first.body, second.body])
    expect((await availability(roomId)).body.slice(0, 2).every(slot => !slot.available)).toBe(true)
  })

  it('allows exactly one of two concurrent moves to the same free slot', async () => {
    const first = await api.post('/api/reservations').send(booking()).expect(201)
    const second = await api.post('/api/reservations').send(booking({ timeSlot: '10:00' })).expect(201)
    const results = await Promise.all([first, second].map(result => api.put(`/api/reservations/${result.body.id}`).send(booking({ timeSlot: '11:00' }))))
    expect(results.map(result => result.status).sort()).toEqual([200, 409])
    expect(reservations.filter(reservation => reservation.timeSlot === '11:00')).toHaveLength(1)
    expect((await availability(roomId)).body.filter(slot => !slot.available)).toHaveLength(2)
  })

  it.each([
    [{ roomId: 999999 }, 404], [{ studentId: 999999 }, 404],
    [{ roomId: [1] }, 400], [{ studentId: true }, 400],
    [{ date: '2027-02-30' }, 400], [{ date: 'bad' }, 400],
    [{ timeSlot: '09:30' }, 400]
  ])('rejects an invalid move without releasing its original slot: %j', async (changes, status) => {
    const created = await api.post('/api/reservations').send(booking()).expect(201)
    const path = `/api/reservations/${created.body.id}`
    await api.put(path).send(booking(changes)).expect(status)
    expect((await api.get(path)).body).toEqual(created.body)
    expect((await availability(roomId)).body[0].available).toBe(false)
  })
})

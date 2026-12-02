import request from 'supertest'
import { describe, it, expect } from 'vitest'
import app from '../../src/app.js'
import Room from '../../src/models/room.model.js'
import { setupTestDb, createRoom, createStudent, createReservation, loginStudent } from '../helpers/mongoTestDb.js'

setupTestDb()

const MISSING_ID = '507f1f77bcf86cd799439011'

describe('Rooms API (/api/rooms)', () => {
  it('supports full CRUD lifecycle with timestamps and ignores extra fields', async () => {
    const emptyList = await request(app).get('/api/rooms')
    expect(emptyList.status).toBe(200)
    expect(emptyList.body).toEqual([])

    const createdRes = await request(app)
      .post('/api/rooms')
      .send({ name: '  Salle Turing  ', capacity: 12, extraField: 'ignored' })
    expect(createdRes.status).toBe(201)
    expect(createdRes.body).toMatchObject({
      name: 'Salle Turing',
      capacity: 12
    })
    expect(createdRes.body._id).toMatch(/^[0-9a-f]{24}$/)
    expect(createdRes.body.createdAt).toBeDefined()
    expect(createdRes.body.updatedAt).toBeDefined()
    expect(createdRes.body.extraField).toBeUndefined()

    const roomId = createdRes.body._id

    const listRes = await request(app).get('/api/rooms')
    expect(listRes.status).toBe(200)
    expect(listRes.body).toHaveLength(1)
    expect(listRes.body[0]._id).toBe(roomId)

    const getRes = await request(app).get(`/api/rooms/${roomId}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body._id).toBe(roomId)
    expect(getRes.body.name).toBe('Salle Turing')

    const updateRes = await request(app)
      .put(`/api/rooms/${roomId}`)
      .send({ name: '  Salle Lovelace  ', capacity: 20, _id: MISSING_ID, hacked: true })
    expect(updateRes.status).toBe(200)
    expect(updateRes.body._id).toBe(roomId)
    expect(updateRes.body.name).toBe('Salle Lovelace')
    expect(updateRes.body.capacity).toBe(20)
    expect(updateRes.body.hacked).toBeUndefined()

    const deleteRes = await request(app).delete(`/api/rooms/${roomId}`)
    expect(deleteRes.status).toBe(204)
    expect(deleteRes.text).toBe('')

    const afterDelete = await request(app).get(`/api/rooms/${roomId}`)
    expect(afterDelete.status).toBe(404)
    expect(afterDelete.body).toEqual({ error: true, message: 'Room not found' })
  })

  it('returns 400 for invalid ObjectId and invalid payloads without mutating DB', async () => {
    const room = await createRoom({ name: 'Salle Initiale', capacity: 6 })

    for (const method of ['get', 'put', 'delete']) {
      const res = await request(app)[method]('/api/rooms/not-an-id')
      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: true, message: 'Expected a valid ID' })
    }

    const badCreate = await request(app)
      .post('/api/rooms')
      .send({ name: '   ', capacity: 10 })
    expect(badCreate.status).toBe(400)
    expect(badCreate.body.error).toBe(true)

    const badUpdate = await request(app)
      .put(`/api/rooms/${room._id}`)
      .send({ name: 'Updated', capacity: 1001 })
    expect(badUpdate.status).toBe(400)
    expect(badUpdate.body.error).toBe(true)

    const listRes = await request(app).get('/api/rooms')
    expect(listRes.body).toHaveLength(1)
    expect(listRes.body[0]).toMatchObject({ name: 'Salle Initiale', capacity: 6 })
  })

  it('returns 404 when getting, updating, or deleting a missing room', async () => {
    const getRes = await request(app).get(`/api/rooms/${MISSING_ID}`)
    expect(getRes.status).toBe(404)
    expect(getRes.body).toEqual({ error: true, message: 'Room not found' })

    const putRes = await request(app)
      .put(`/api/rooms/${MISSING_ID}`)
      .send({ name: 'Ghost', capacity: 5 })
    expect(putRes.status).toBe(404)
    expect(putRes.body).toEqual({ error: true, message: 'Room not found' })

    const delRes = await request(app).delete(`/api/rooms/${MISSING_ID}`)
    expect(delRes.status).toBe(404)
    expect(delRes.body).toEqual({ error: true, message: 'Room not found' })
  })

  it('blocks deletion with 409 while room has an active reservation and allows it afterwards', async () => {
    const room = await createRoom({ name: 'Salle Protegee', capacity: 4 })
    const student = await createStudent()
    const reservation = await createReservation({
      roomId: room._id,
      studentId: student._id
    })

    const blockedDelete = await request(app).delete(`/api/rooms/${room._id}`)
    expect(blockedDelete.status).toBe(409)
    expect(blockedDelete.body).toEqual({
      error: true,
      message: "Cancel this room's reservations before deleting it"
    })

    const stillExists = await request(app).get(`/api/rooms/${room._id}`)
    expect(stillExists.status).toBe(200)

    const agent = await loginStudent(student)
    const cancelRes = await agent.delete(`/api/reservations/${reservation._id}`)
    expect(cancelRes.status).toBe(204)

    const allowedDelete = await request(app).delete(`/api/rooms/${room._id}`)
    expect(allowedDelete.status).toBe(204)
  })

  it('supports Room Mongoose query helpers byMinCapacity and byName', async () => {
    await createRoom({ name: 'Petite Salle', capacity: 4 })
    await createRoom({ name: 'Grande Salle', capacity: 25 })

    const largeRooms = await Room.find().byMinCapacity(10).lean()
    expect(largeRooms).toHaveLength(1)
    expect(largeRooms[0].name).toBe('Grande Salle')

    const namedRooms = await Room.find().byName('  Petite Salle  ').lean()
    expect(namedRooms).toHaveLength(1)
    expect(namedRooms[0].capacity).toBe(4)
  })
})

import { beforeEach, describe, it, expect } from 'vitest'
import { api, resetData, createRoom, createStudent, createReservation } from './helpers/studyroom.js'

beforeEach(resetData)

describe('Rooms CRUD — DLNJP-13', () => {
  it('lists, creates, retrieves, updates and deletes a room', async () => {
    expect((await api.get('/api/rooms').expect(200)).body).toEqual([])
    const room = await createRoom({ name: ' Salle A ' })
    expect(room).toEqual({ id: expect.any(Number), name: 'Salle A', capacity: 6 })
    expect((await api.get(`/api/rooms/${room.id}`).expect(200)).body).toEqual(room)

    const updated = await api.put(`/api/rooms/${room.id}`).send({
      name: ' Salle B ', capacity: 10, id: 999, extra: 'ignored'
    }).expect(200)
    expect(updated.body).toEqual({ id: room.id, name: 'Salle B', capacity: 10 })
    expect((await api.get('/api/rooms')).body).toEqual([updated.body])
    const deleted = await api.delete(`/api/rooms/${room.id}`).expect(204)
    expect(deleted.text).toBe('')
    await api.get(`/api/rooms/${room.id}`).expect(404)
    expect((await api.get('/api/rooms')).body).toEqual([])
    expect((await createRoom()).id).toBeGreaterThan(room.id)
  })

  it.each([
    {}, { name: 'B' }, { capacity: 8 }, { name: ' ', capacity: 8 },
    { name: 'x'.repeat(121), capacity: 8 }, { name: null, capacity: 8 },
    { name: 'B', capacity: 0 }, { name: 'B', capacity: 1001 },
    { name: 'B', capacity: 1.5 }, { name: 'B', capacity: '8' }
  ])('rejects an invalid full update without changing the room: %j', async body => {
    const room = await createRoom()
    const response = await api.put(`/api/rooms/${room.id}`).send(body).expect(400)
    expect(response.body).toMatchObject({ error: true, message: expect.any(String) })
    expect((await api.get(`/api/rooms/${room.id}`)).body).toEqual(room)
  })

  it.each(['0', '-1', 'abc', '1.5', '9007199254740992'])('rejects invalid path ID %s', async id => {
    for (const method of ['get', 'put', 'delete']) {
      const result = await api[method](`/api/rooms/${id}`).send({ name: 'B', capacity: 8 }).expect(400)
      expect(result.body.error).toBe(true)
    }
  })

  it('returns 404 for a missing room in GET, PUT and DELETE', async () => {
    await api.get('/api/rooms/999999').expect(404)
    await api.put('/api/rooms/999999').send({ name: 'B', capacity: 8 }).expect(404)
    await api.delete('/api/rooms/999999').expect(404)
  })

  it('protects a booked room until its reservation is cancelled', async () => {
    const room = await createRoom()
    const student = await createStudent()
    const reservation = await createReservation(room.id, student.id)
    await api.delete(`/api/rooms/${room.id}`).expect(409)
    expect((await api.get(`/api/rooms/${room.id}`)).body).toEqual(room)
    expect((await api.get(`/api/reservations/${reservation.id}`)).body).toEqual(reservation)
    await api.delete(`/api/reservations/${reservation.id}`).expect(204)
    await api.delete(`/api/rooms/${room.id}`).expect(204)
  })
})

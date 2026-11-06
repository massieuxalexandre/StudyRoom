import { beforeEach, describe, it, expect } from 'vitest'
import { api, resetData, createRoom, createStudent, createReservation } from './helpers/studyroom.js'

let room
let student
const date = '2027-01-15'
const booking = (changes = {}) => ({ roomId: room.id, studentId: student.id, date, timeSlot: '09:00', ...changes })
const availability = () => api.get(`/api/rooms/${room.id}/availability?date=${date}`)

beforeEach(async () => {
  resetData()
  room = await createRoom()
  student = await createStudent()
})

describe('Reservations CRUD — DLNJP-15', () => {
  it('retrieves, moves and cancels a reservation, updating both slots', async () => {
    expect((await api.get('/api/reservations').expect(200)).body).toEqual([])
    const reservation = await createReservation(room.id, student.id)
    expect((await api.get(`/api/reservations/${reservation.id}`).expect(200)).body).toEqual(reservation)
    const updated = await api.put(`/api/reservations/${reservation.id}`).send(booking({
      roomId: String(room.id), studentId: String(student.id), timeSlot: '10:00', id: 999, extra: 'ignored'
    })).expect(200)
    expect(updated.body).toEqual({ id: reservation.id, ...booking({ timeSlot: '10:00' }) })
    const slots = (await availability().expect(200)).body
    expect(slots.find(slot => slot.timeSlot === '09:00').available).toBe(true)
    expect(slots.find(slot => slot.timeSlot === '10:00').available).toBe(false)
    expect((await api.get('/api/reservations')).body).toEqual([updated.body])
    const deleted = await api.delete(`/api/reservations/${reservation.id}`).expect(204)
    expect(deleted.text).toBe('')
    expect((await availability()).body.every(slot => slot.available)).toBe(true)
    await api.get(`/api/reservations/${reservation.id}`).expect(404)
    expect((await createReservation(room.id, student.id)).id).toBeGreaterThan(reservation.id)
  })

  it('allows keeping its own slot and moving to another room/student/date', async () => {
    const reservation = await createReservation(room.id, student.id)
    const path = `/api/reservations/${reservation.id}`
    expect((await api.put(path).send(booking()).expect(200)).body).toEqual(reservation)
    const otherRoom = await createRoom({ name: 'Salle B' })
    const otherStudent = await createStudent({ name: 'Bob', email: 'bob@example.com' })
    const data = booking({ roomId: otherRoom.id, studentId: otherStudent.id, date: '2027-01-16' })
    expect((await api.put(path).send(data).expect(200)).body).toEqual({ id: reservation.id, ...data })
    expect((await availability()).body.every(slot => slot.available)).toBe(true)
  })

  it('refuses an occupied target slot and preserves the original booking', async () => {
    const first = await createReservation(room.id, student.id)
    await createReservation(room.id, student.id, { timeSlot: '10:00' })
    const before = (await availability()).body
    const response = await api.put(`/api/reservations/${first.id}`).send(booking({ timeSlot: '10:00' })).expect(409)
    expect(response.body.error).toBe(true)
    expect((await api.get(`/api/reservations/${first.id}`)).body).toEqual(first)
    expect((await availability()).body).toEqual(before)
  })

  it.each([
    { roomId: true }, { roomId: '1e0' }, { studentId: 0 }, { studentId: 1.5 },
    { date: '2027-02-29' }, { date: '2027-04-31' }, { date: 'bad' },
    { date: null }, { timeSlot: '09:30' }, { timeSlot: null }
  ])('rejects an invalid update atomically: %j', async changes => {
    const reservation = await createReservation(room.id, student.id)
    await api.put(`/api/reservations/${reservation.id}`).send(booking(changes)).expect(400)
    expect((await api.get(`/api/reservations/${reservation.id}`)).body).toEqual(reservation)
  })

  it('requires every business field on PUT', async () => {
    const reservation = await createReservation(room.id, student.id)
    for (const field of ['roomId', 'studentId', 'date', 'timeSlot']) {
      const data = booking()
      delete data[field]
      await api.put(`/api/reservations/${reservation.id}`).send(data).expect(400)
    }
    expect((await api.get(`/api/reservations/${reservation.id}`)).body).toEqual(reservation)
  })

  it('refuses missing references without changing the reservation', async () => {
    const reservation = await createReservation(room.id, student.id)
    for (const changes of [{ roomId: 999999 }, { studentId: 999999 }]) {
      await api.put(`/api/reservations/${reservation.id}`).send(booking(changes)).expect(404)
    }
    expect((await api.get(`/api/reservations/${reservation.id}`)).body).toEqual(reservation)
  })

  it.each(['0', '-1', 'abc', '1.5', '9007199254740992'])('rejects invalid path ID %s', async id => {
    for (const method of ['get', 'put', 'delete']) {
      await api[method](`/api/reservations/${id}`).send(booking()).expect(400)
    }
  })

  it('returns 404 for a missing reservation in GET, PUT and DELETE', async () => {
    await api.get('/api/reservations/999999').expect(404)
    await api.put('/api/reservations/999999').send(booking()).expect(404)
    await api.delete('/api/reservations/999999').expect(404)
  })
})

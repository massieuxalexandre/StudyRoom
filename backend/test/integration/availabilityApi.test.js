import request from 'supertest'
import { describe, it, expect } from 'vitest'
import app from '../../src/app.js'
import { setupTestDb, createRoom, createStudent, createReservation } from '../helpers/mongoTestDb.js'

setupTestDb()

const MISSING_ID = '507f1f77bcf86cd799439014'

describe('Room Availability API (/api/rooms/:roomId/availability)', () => {
  it('reflects initial free slots, booking, rescheduling, and cancellation dynamically', async () => {
    const room = await createRoom()
    const otherRoom = await createRoom({ name: 'Salle B', capacity: 12 })
    const student = await createStudent()
    const date = '2027-05-12'

    // Initially all 6 slots are available
    const initialRes = await request(app).get(`/api/rooms/${room._id}/availability?date=${date}`)
    expect(initialRes.status).toBe(200)
    expect(initialRes.body).toEqual([
      { timeSlot: '09:00', available: true },
      { timeSlot: '10:00', available: true },
      { timeSlot: '11:00', available: true },
      { timeSlot: '14:00', available: true },
      { timeSlot: '15:00', available: true },
      { timeSlot: '16:00', available: true }
    ])

    // Booking on another room or another date does not affect this room/date
    await createReservation({ roomId: otherRoom._id, studentId: student._id, date, timeSlot: '09:00' })
    await createReservation({ roomId: room._id, studentId: student._id, date: '2027-05-13', timeSlot: '09:00' })

    // Book 10:00 on target room/date
    const reservation = await createReservation({
      roomId: room._id,
      studentId: student._id,
      date,
      timeSlot: '10:00'
    })

    const bookedRes = await request(app).get(`/api/rooms/${room._id}/availability?date=${date}`)
    expect(bookedRes.status).toBe(200)
    expect(bookedRes.body.find(slot => slot.timeSlot === '10:00')).toEqual({
      timeSlot: '10:00',
      available: false
    })
    expect(bookedRes.body.find(slot => slot.timeSlot === '09:00')).toEqual({
      timeSlot: '09:00',
      available: true
    })

    // Reschedule 10:00 -> 15:00
    const updateRes = await request(app)
      .put(`/api/reservations/${reservation._id}`)
      .send({
        roomId: room._id,
        studentId: student._id,
        date,
        timeSlot: '15:00'
      })
    expect(updateRes.status).toBe(200)

    const rescheduledRes = await request(app).get(`/api/rooms/${room._id}/availability?date=${date}`)
    expect(rescheduledRes.status).toBe(200)
    expect(rescheduledRes.body.find(slot => slot.timeSlot === '10:00')?.available).toBe(true)
    expect(rescheduledRes.body.find(slot => slot.timeSlot === '15:00')?.available).toBe(false)

    // Cancel reservation -> frees 15:00
    const deleteRes = await request(app).delete(`/api/reservations/${reservation._id}`)
    expect(deleteRes.status).toBe(204)

    const freedRes = await request(app).get(`/api/rooms/${room._id}/availability?date=${date}`)
    expect(freedRes.status).toBe(200)
    expect(freedRes.body.every(slot => slot.available === true)).toBe(true)
  })

  it('returns 400 for invalid roomId or invalid date query', async () => {
    const room = await createRoom()

    const badRoomId = await request(app).get('/api/rooms/bad-id/availability?date=2027-05-12')
    expect(badRoomId.status).toBe(400)
    expect(badRoomId.body).toEqual({ error: true, message: 'Expected a valid ID' })

    const missingDate = await request(app).get(`/api/rooms/${room._id}/availability`)
    expect(missingDate.status).toBe(400)
    expect(missingDate.body).toEqual({ error: true, message: 'date must use YYYY-MM-DD' })

    const impossibleDate = await request(app).get(`/api/rooms/${room._id}/availability?date=2027-02-30`)
    expect(impossibleDate.status).toBe(400)
    expect(impossibleDate.body).toEqual({ error: true, message: 'Invalid date' })
  })

  it('returns 404 when the room does not exist', async () => {
    const res = await request(app).get(`/api/rooms/${MISSING_ID}/availability?date=2027-05-12`)
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: true, message: 'Room not found' })
  })

  it('exposes group reservation metadata only for group-booked slots', async () => {
    const room = await createRoom({ name: 'Salle Groupe', capacity: 6 })
    const student = await createStudent({ name: 'Lea', email: 'lea@edu.devinci.fr' })

    const created = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student._id,
        date: '2027-06-16',
        timeSlot: '14:00',
        isGroup: true
      })
    expect(created.status).toBe(201)

    const availRes = await request(app).get(`/api/rooms/${room._id}/availability?date=2027-06-16`)
    expect(availRes.status).toBe(200)
    expect(availRes.body.find(slot => slot.timeSlot === '14:00')).toEqual({
      timeSlot: '14:00',
      available: false,
      isGroup: true,
      participantCount: 1
    })
  })
})

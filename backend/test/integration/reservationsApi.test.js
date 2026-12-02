import request from 'supertest'
import { describe, it, expect } from 'vitest'
import app from '../../src/app.js'
import Reservation from '../../src/models/reservation.model.js'
import { setupTestDb, createRoom, createStudent, createReservation } from '../helpers/mongoTestDb.js'

setupTestDb()

const MISSING_ID = '507f1f77bcf86cd799439013'

describe('Reservations API (/api/reservations)', () => {
  it('supports full CRUD lifecycle including rescheduling and keeping own slot', async () => {
    const room = await createRoom()
    const student1 = await createStudent({ name: 'Alice', email: 'alice@esilv.fr' })
    const student2 = await createStudent({ name: 'Bob', email: 'bob@esilv.fr' })

    const emptyList = await request(app).get('/api/reservations')
    expect(emptyList.status).toBe(200)
    expect(emptyList.body).toEqual([])

    const createdRes = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student1._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(createdRes.status).toBe(201)
    expect(createdRes.body).toMatchObject({
      roomId: room._id,
      studentId: student1._id,
      date: '2027-05-12',
      timeSlot: '09:00'
    })
    expect(createdRes.body._id).toMatch(/^[0-9a-f]{24}$/)

    const reservationId = createdRes.body._id

    const listRes = await request(app).get('/api/reservations')
    expect(listRes.status).toBe(200)
    expect(listRes.body).toHaveLength(1)

    const getRes = await request(app).get(`/api/reservations/${reservationId}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body._id).toBe(reservationId)

    // Keeping own slot when updating studentId is allowed
    const sameSlotRes = await request(app)
      .put(`/api/reservations/${reservationId}`)
      .send({
        roomId: room._id,
        studentId: student2._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(sameSlotRes.status).toBe(200)
    expect(sameSlotRes.body._id).toBe(reservationId)
    expect(sameSlotRes.body.studentId).toBe(student2._id)

    // Rescheduling to another slot
    const rescheduleRes = await request(app)
      .put(`/api/reservations/${reservationId}`)
      .send({
        roomId: room._id,
        studentId: student2._id,
        date: '2027-05-12',
        timeSlot: '14:00'
      })
    expect(rescheduleRes.status).toBe(200)
    expect(rescheduleRes.body.timeSlot).toBe('14:00')

    const deleteRes = await request(app).delete(`/api/reservations/${reservationId}`)
    expect(deleteRes.status).toBe(204)

    const afterDelete = await request(app).get(`/api/reservations/${reservationId}`)
    expect(afterDelete.status).toBe(404)
    expect(afterDelete.body).toEqual({ error: true, message: 'Reservation not found' })
  })

  it('returns 400 for invalid ObjectIds, impossible dates, and invalid timeSlots without mutating DB', async () => {
    const room = await createRoom()
    const student = await createStudent()
    const reservation = await createReservation({
      roomId: room._id,
      studentId: student._id,
      date: '2027-05-12',
      timeSlot: '10:00'
    })

    for (const method of ['get', 'put', 'delete']) {
      const res = await request(app)[method]('/api/reservations/bad-id')
      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: true, message: 'Expected a valid ID' })
    }

    const badDateCreate = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student._id,
        date: '2027-02-30',
        timeSlot: '11:00'
      })
    expect(badDateCreate.status).toBe(400)
    expect(badDateCreate.body).toEqual({ error: true, message: 'Invalid date' })

    const badSlotUpdate = await request(app)
      .put(`/api/reservations/${reservation._id}`)
      .send({
        roomId: room._id,
        studentId: student._id,
        date: '2027-05-12',
        timeSlot: '12:00'
      })
    expect(badSlotUpdate.status).toBe(400)
    expect(badSlotUpdate.body).toEqual({ error: true, message: 'Invalid timeSlot' })

    const listRes = await request(app).get('/api/reservations')
    expect(listRes.body).toHaveLength(1)
    expect(listRes.body[0].timeSlot).toBe('10:00')
  })

  it('returns 404 when room, student, or reservation does not exist', async () => {
    const room = await createRoom()
    const student = await createStudent()

    const missingRoomRes = await request(app)
      .post('/api/reservations')
      .send({
        roomId: MISSING_ID,
        studentId: student._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(missingRoomRes.status).toBe(404)
    expect(missingRoomRes.body).toEqual({ error: true, message: 'Room not found' })

    const missingStudentRes = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: MISSING_ID,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(missingStudentRes.status).toBe(404)
    expect(missingStudentRes.body).toEqual({ error: true, message: 'Student not found' })

    const getMissing = await request(app).get(`/api/reservations/${MISSING_ID}`)
    expect(getMissing.status).toBe(404)

    const putMissing = await request(app)
      .put(`/api/reservations/${MISSING_ID}`)
      .send({
        roomId: room._id,
        studentId: student._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(putMissing.status).toBe(404)

    const delMissing = await request(app).delete(`/api/reservations/${MISSING_ID}`)
    expect(delMissing.status).toBe(404)
  })

  it('rejects double-booking with 409 on POST and PUT without mutating DB', async () => {
    const room = await createRoom()
    const student1 = await createStudent({ name: 'Alice', email: 'alice@esilv.fr' })
    const student2 = await createStudent({ name: 'Bob', email: 'bob@esilv.fr' })

    await createReservation({
      roomId: room._id,
      studentId: student1._id,
      date: '2027-05-12',
      timeSlot: '09:00'
    })

    const conflictPost = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student2._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(conflictPost.status).toBe(409)
    expect(conflictPost.body).toEqual({
      error: true,
      message: 'This room is already reserved for this date and time slot'
    })

    const secondReservation = await createReservation({
      roomId: room._id,
      studentId: student2._id,
      date: '2027-05-12',
      timeSlot: '10:00'
    })

    const conflictPut = await request(app)
      .put(`/api/reservations/${secondReservation._id}`)
      .send({
        roomId: room._id,
        studentId: student2._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(conflictPut.status).toBe(409)

    const unchanged = await request(app).get(`/api/reservations/${secondReservation._id}`)
    expect(unchanged.status).toBe(200)
    expect(unchanged.body.timeSlot).toBe('10:00')
  })

  it('supports Reservation Mongoose query helper forStudent', async () => {
    const room = await createRoom()
    const student1 = await createStudent({ name: 'Alice', email: 'alice@esilv.fr' })
    const student2 = await createStudent({ name: 'Bob', email: 'bob@esilv.fr' })

    await createReservation({ roomId: room._id, studentId: student1._id, timeSlot: '09:00' })
    await createReservation({ roomId: room._id, studentId: student2._id, timeSlot: '10:00' })

    const aliceReservations = await Reservation.find().forStudent(student1._id).lean()
    expect(aliceReservations).toHaveLength(1)
    expect(aliceReservations[0].timeSlot).toBe('09:00')
  })

  it('supports group reservations with auto-generated code, joining via code, and capacity/auth checks', async () => {
    const room = await createRoom({ name: 'Group Box', capacity: 2 })
    const student1 = await createStudent({ name: 'Alice', email: 'alice@edu.devinci.fr' })
    const student2 = await createStudent({ name: 'Bob', email: 'bob@edu.devinci.fr' })
    const student3 = await createStudent({ name: 'Chloe', email: 'chloe@edu.devinci.fr' })

    const hostRes = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student1._id,
        date: '2027-06-15',
        timeSlot: '10:00',
        isGroup: true
      })
    expect(hostRes.status).toBe(201)
    expect(hostRes.body.isGroup).toBe(true)
    expect(hostRes.body.groupCode).toMatch(/^[A-Z0-9]{6,8}$/)

    const groupCode = hostRes.body.groupCode

    // Without code, second student cannot book this slot
    const noCodeRes = await request(app)
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student2._id,
        date: '2027-06-15',
        timeSlot: '10:00'
      })
    expect(noCodeRes.status).toBe(409)

    // Wrong code on /join returns 404
    const wrongJoin = await request(app)
      .post('/api/reservations/join')
      .send({ studentId: student2._id, groupCode: 'WRONG99' })
    expect(wrongJoin.status).toBe(404)

    // Valid code on /join succeeds (201)
    const joinRes = await request(app)
      .post('/api/reservations/join')
      .send({ studentId: student2._id, groupCode: groupCode.toLowerCase() })
    expect(joinRes.status).toBe(201)
    expect(joinRes.body).toMatchObject({
      roomId: room._id,
      studentId: student2._id,
      date: '2027-06-15',
      timeSlot: '10:00',
      isGroup: true,
      groupCode
    })

    // Duplicate student join returns 409
    const dupJoin = await request(app)
      .post('/api/reservations/join')
      .send({ studentId: student2._id, groupCode })
    expect(dupJoin.status).toBe(409)

    // Third student exceeds room capacity (2) -> 409
    const fullJoin = await request(app)
      .post('/api/reservations/join')
      .send({ studentId: student3._id, groupCode })
    expect(fullJoin.status).toBe(409)
  })
})

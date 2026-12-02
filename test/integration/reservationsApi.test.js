import request from 'supertest'
import { describe, it, expect } from 'vitest'
import app from '../../src/app.js'
import Reservation from '../../src/models/reservation.model.js'
import { setupTestDb, createRoom, createStudent, createReservation, loginStudent } from '../helpers/mongoTestDb.js'

setupTestDb()

const MISSING_ID = '507f1f77bcf86cd799439013'

describe('Reservations API (/api/reservations)', () => {
  it('supports full CRUD lifecycle including rescheduling and keeping own slot', async () => {
    const room = await createRoom()
    const student1 = await createStudent({ name: 'Alice', email: 'alice.dupont@edu.devinci.fr' })
    const agent = await loginStudent(student1)

    const emptyList = await request(app).get('/api/reservations')
    expect(emptyList.status).toBe(200)
    expect(emptyList.body).toEqual([])

    const createdRes = await agent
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

    const sameSlotRes = await agent
      .put(`/api/reservations/${reservationId}`)
      .send({
        roomId: room._id,
        studentId: student1._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(sameSlotRes.status).toBe(200)
    expect(sameSlotRes.body._id).toBe(reservationId)
    expect(sameSlotRes.body.studentId).toBe(student1._id)

    // Rescheduling to another slot
    const rescheduleRes = await agent
      .put(`/api/reservations/${reservationId}`)
      .send({
        roomId: room._id,
        studentId: student1._id,
        date: '2027-05-12',
        timeSlot: '14:00'
      })
    expect(rescheduleRes.status).toBe(200)
    expect(rescheduleRes.body.timeSlot).toBe('14:00')

    const deleteRes = await agent.delete(`/api/reservations/${reservationId}`)
    expect(deleteRes.status).toBe(204)

    const afterDelete = await request(app).get(`/api/reservations/${reservationId}`)
    expect(afterDelete.status).toBe(404)
    expect(afterDelete.body).toEqual({ error: true, message: 'Reservation not found' })
  })

  it('returns 400 for invalid ObjectIds, impossible dates, and invalid timeSlots without mutating DB', async () => {
    const room = await createRoom()
    const student = await createStudent()
    const agent = await loginStudent(student)
    const reservation = await createReservation({
      roomId: room._id,
      studentId: student._id,
      date: '2027-05-12',
      timeSlot: '10:00'
    })

    for (const method of ['get', 'put', 'delete']) {
      const res = await agent[method]('/api/reservations/bad-id')
      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: true, message: 'Expected a valid ID' })
    }

    const badDateCreate = await agent
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: student._id,
        date: '2027-02-30',
        timeSlot: '11:00'
      })
    expect(badDateCreate.status).toBe(400)
    expect(badDateCreate.body).toEqual({ error: true, message: 'Invalid date' })

    const badSlotUpdate = await agent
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

  it('reports missing rooms or reservations and rejects a different student ID', async () => {
    const room = await createRoom()
    const student = await createStudent()
    const agent = await loginStudent(student)

    const missingRoomRes = await agent
      .post('/api/reservations')
      .send({
        roomId: MISSING_ID,
        studentId: student._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(missingRoomRes.status).toBe(404)
    expect(missingRoomRes.body).toEqual({ error: true, message: 'Room not found' })

    const missingStudentRes = await agent
      .post('/api/reservations')
      .send({
        roomId: room._id,
        studentId: MISSING_ID,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(missingStudentRes.status).toBe(403)
    expect(missingStudentRes.body).toEqual({ error: true, message: 'Use your own student account' })

    const getMissing = await request(app).get(`/api/reservations/${MISSING_ID}`)
    expect(getMissing.status).toBe(404)

    const putMissing = await agent
      .put(`/api/reservations/${MISSING_ID}`)
      .send({
        roomId: room._id,
        studentId: student._id,
        date: '2027-05-12',
        timeSlot: '09:00'
      })
    expect(putMissing.status).toBe(404)

    const delMissing = await agent.delete(`/api/reservations/${MISSING_ID}`)
    expect(delMissing.status).toBe(404)
  })

  it('rejects double-booking with 409 on POST and PUT without mutating DB', async () => {
    const room = await createRoom()
    const student1 = await createStudent({ name: 'Alice', email: 'alice.dupont@edu.devinci.fr' })
    const student2 = await createStudent({ name: 'Bob', email: 'bob.bernard@edu.devinci.fr' })
    const agent = await loginStudent(student2)

    await createReservation({
      roomId: room._id,
      studentId: student1._id,
      date: '2027-05-12',
      timeSlot: '09:00'
    })

    const conflictPost = await agent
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

    const conflictPut = await agent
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
    const student1 = await createStudent({ name: 'Alice', email: 'alice.dupont@edu.devinci.fr' })
    const student2 = await createStudent({ name: 'Bob', email: 'bob.bernard@edu.devinci.fr' })

    await createReservation({ roomId: room._id, studentId: student1._id, timeSlot: '09:00' })
    await createReservation({ roomId: room._id, studentId: student2._id, timeSlot: '10:00' })

    const aliceReservations = await Reservation.find().forStudent(student1._id).lean()
    expect(aliceReservations).toHaveLength(1)
    expect(aliceReservations[0].timeSlot).toBe('09:00')
  })

  it('joins the existing slot with a four-digit code and keeps the code private', async () => {
    const room = await createRoom()
    const organizer = await createStudent()
    const guest = await createStudent({ name: 'Louise', email: 'louise.invite@edu.devinci.fr' })
    const organizerAgent = await loginStudent(organizer)
    const guestAgent = await loginStudent(guest)
    const payload = { roomId: room._id, studentId: organizer._id, date: '2027-05-12', timeSlot: '09:00' }
    const create = await organizerAgent.post('/api/reservations').send({ ...payload, joinCode: '0042' })
    expect(create.status).toBe(201)
    expect(create.body).toMatchObject({ joinable: true, participantIds: [] })

    const path = `/api/reservations/${create.body._id}`
    const join = () => guestAgent.post(`${path}/join`).send({ joinCode: '0042' })
    const first = await join()
    const repeated = await join()
    const detail = await request(app).get(path)
    const list = await request(app).get('/api/reservations')
    expect(list.body).toHaveLength(1)
    for (const result of [first, repeated, detail, { status: 200, body: list.body[0] }]) {
      expect(result.status).toBe(200)
      expect(result.body).toMatchObject({ ...payload, _id: create.body._id, participantIds: [guest._id], joinable: true })
    }
    for (const body of [create.body, first.body, detail.body, list.body[0]]) {
      expect(body).not.toHaveProperty('joinCode')
      expect(body).not.toHaveProperty('joinCodeHash')
      expect(body).not.toHaveProperty('joinWindowEndsAt')
      expect(body).not.toHaveProperty('joinAttempts')
    }
    const stored = await Reservation.findById(create.body._id).select('+joinCodeHash').lean()
    expect(stored.joinCodeHash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{64}$/)
    expect(await Reservation.find().forStudent(guest._id)).toHaveLength(1)
    expect((await request(app).delete(`/api/students/${guest._id}`)).status).toBe(409)

    const transfer = await organizerAgent.put(path).send({ ...payload, studentId: guest._id })
    expect(transfer.status).toBe(403)
    const moved = await organizerAgent.put(path).send({ ...payload, timeSlot: '10:00' })
    expect(moved.status).toBe(200)
    expect(moved.body).toMatchObject({ timeSlot: '10:00', joinable: true, participantIds: [guest._id] })
  })

  it('validates invitations and limits consecutive incorrect codes', async () => {
    const room = await createRoom()
    const organizer = await createStudent()
    const guest = await createStudent({ name: 'Mila', email: 'mila.invite@edu.devinci.fr' })
    const organizerAgent = await loginStudent(organizer)
    const guestAgent = await loginStudent(guest)
    const payload = { roomId: room._id, studentId: organizer._id, date: '2027-05-12', timeSlot: '09:00' }

    const invalid = await organizerAgent.post('/api/reservations').send({ ...payload, joinCode: 1234 })
    expect(invalid.status).toBe(400)
    const privateBooking = await createReservation(payload)
    expect(privateBooking).toMatchObject({ joinable: false, participantIds: [] })
    const tryJoin = (id, joinCode) => guestAgent.post(`/api/reservations/${id}/join`).send({ joinCode })
    expect((await tryJoin(privateBooking._id, '0042')).status).toBe(403)
    const shared = await createReservation({ ...payload, timeSlot: '10:00', joinCode: '0042' })
    expect((await tryJoin(shared._id, '123')).status).toBe(400)
    for (let count = 0; count < 5; count++) {
      const wrong = await tryJoin(shared._id, '9876')
      expect(wrong.status).toBe(403)
      expect(wrong.body.message).toBe('Incorrect reservation code')
    }
    const throttled = await tryJoin(shared._id, '0042')
    expect(throttled.status).toBe(429)
    expect(throttled.headers['retry-after']).toBe('300')
    await Reservation.updateOne({ _id: shared._id }, { joinWindowEndsAt: new Date(0) })
    expect((await tryJoin(shared._id, '0042')).status).toBe(200)
  })

  it('enforces room capacity when two students join concurrently', async () => {
    const room = await createRoom({ capacity: 2 })
    const organizer = await createStudent()
    const guest1 = await createStudent({ name: 'Camille', email: 'camille.invite@edu.devinci.fr' })
    const guest2 = await createStudent({ name: 'Sam', email: 'sam.invite@edu.devinci.fr' })
    const organizerAgent = await loginStudent(organizer)
    const guests = await Promise.all([guest1, guest2].map(loginStudent))
    const booking = await createReservation({ roomId: room._id, studentId: organizer._id, joinCode: '0042' })

    const responses = await Promise.all(guests.map(agent => agent
      .post(`/api/reservations/${booking._id}/join`)
      .send({ joinCode: '0042' })))
    expect(responses.map(res => res.status).sort()).toEqual([200, 409])
    const detail = await request(app).get(`/api/reservations/${booking._id}`)
    expect(detail.body.participantIds).toHaveLength(1)

    const smallRoom = await createRoom({ name: 'Box individuel', capacity: 1 })
    const move = await organizerAgent.put(`/api/reservations/${booking._id}`)
      .send({ roomId: smallRoom._id, studentId: organizer._id, date: booking.date, timeSlot: booking.timeSlot })
    expect(move.status).toBe(409)
    expect(move.body.message).toBe('The room has no seats left')
  })
})

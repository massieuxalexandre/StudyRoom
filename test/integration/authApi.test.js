import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../../src/app.js'
import Student from '../../src/models/student.model.js'
import { createRoom, createStudent, loginStudent, setupTestDb } from '../helpers/mongoTestDb.js'

setupTestDb()

describe('Student accounts', () => {
  it('accepts only the student email format and never includes password hashes in responses', async () => {
    for (const email of ['alice.martin@gmail.com', 'alice@edu.devinci.fr', 'alice.martin@edu.devinci.fr.example.test']) {
      expect((await request(app).post('/api/students').send({ name: 'Alice Martin', email })).status).toBe(400)
      expect((await request(app).post('/api/auth/login').send({ email, password: '1234' })).status).toBe(400)
    }
    const student = await createStudent()
    expect(student).not.toHaveProperty('passwordHash')
    const duplicate = await request(app).post('/api/students').send({ name: 'Alice Martin', email: student.email.toUpperCase() })
    expect(duplicate.status).toBe(409)
    const wrongPassword = await request(app).post('/api/auth/login').send({ email: student.email, password: '0000' })
    expect(wrongPassword.status).toBe(401)
    expect(wrongPassword.headers['set-cookie']).toBeUndefined()

    const agent = request.agent(app)
    const login = await agent.post('/api/auth/login').send({ email: ` ${student.email.toUpperCase()} `, password: '1234' })
    expect(login.status).toBe(200)
    expect(login.body.student).toEqual({ _id: student._id, email: student.email, name: student.name })
    expect(login.headers['set-cookie'][0]).toMatch(/HttpOnly.*SameSite=Strict/)
    expect((await agent.get('/api/auth/session')).body).toEqual(login.body)
    expect((await agent.delete('/api/auth/session')).status).toBe(204)
    expect((await agent.get('/api/auth/session')).body).toEqual({ student: null })
  })

  it('sets the default password on first login for existing students with eligible emails', async () => {
    const legacy = { name: 'Camille Martin', email: 'camille.martin@edu.devinci.fr' }
    const result = await Student.collection.insertOne(legacy)
    await loginStudent(legacy)
    const updated = await Student.findById(result.insertedId).select('+passwordHash').lean()
    expect(updated.passwordHash).toMatch(/^[a-f0-9]{32}:[a-f0-9]{64}$/)
  })

  it('creates a student only after a valid first-time address, school and year are submitted', async () => {
    const email = 'jean-pierre.dubois@edu.devinci.fr'
    const agent = request.agent(app)
    const first = await agent.post('/api/auth/login').send({ email: ` ${email.toUpperCase()} ` })
    expect(first.status).toBe(202)
    expect(first.body).toEqual({ registrationRequired: true, email })
    expect(first.headers['set-cookie']).toBeUndefined()
    expect(await Student.exists({ email })).toBeNull()

    for (const profile of [
      { email: 'jean-pierre.dubois@example.test', school: 'ESILV', studyYear: 3 },
      { email, studyYear: 3 },
      { email, school: 'Autre', studyYear: 3 },
      { email, school: 'ESILV' },
      { email, school: 'ESILV', studyYear: 6 }
    ]) {
      expect((await agent.post('/api/auth/register').send(profile)).status).toBe(400)
    }
    expect(await Student.exists({ email })).toBeNull()

    const profile = { email, school: 'ESILV', studyYear: 3 }
    const created = await agent.post('/api/auth/register').send(profile)
    expect(created.status).toBe(201)
    expect(created.body.student).toMatchObject({ name: 'Jean-Pierre Dubois', ...profile })
    expect((await agent.get('/api/auth/session')).body).toEqual(created.body)
    const room = await createRoom()
    const booking = await agent.post('/api/reservations').send({ roomId: room._id, date: '2027-05-12', timeSlot: '09:00' })
    expect(booking.status).toBe(201)
    expect(booking.body.studentId).toBe(created.body.student._id)

    expect((await agent.post('/api/auth/register').send({ ...profile, school: 'EMLV', studyYear: 5 })).status).toBe(409)
    expect(await Student.countDocuments({ email })).toBe(1)
    expect((await agent.delete('/api/auth/session')).status).toBe(204)
    expect((await agent.post('/api/auth/login').send({ email })).status).toBe(401)
    const login = await agent.post('/api/auth/login').send({ email, password: '1234' })
    expect(login.status).toBe(200)
    expect(login.body).toEqual(created.body)
  })

  it('uses the logged-in identity for bookings and requires the organizer for changes', async () => {
    const organizer = await createStudent()
    const guest = await createStudent({ name: 'Mila Blanc', email: 'mila.blanc@edu.devinci.fr' })
    const room = await createRoom()
    const payload = { roomId: room._id, date: '2027-05-12', timeSlot: '09:00' }
    const anonymous = request(app)
    expect((await anonymous.post('/api/reservations').send(payload)).status).toBe(401)

    const ownerAgent = await loginStudent(organizer)
    const guestAgent = await loginStudent(guest)
    expect((await ownerAgent.post('/api/reservations').send({ ...payload, studentId: guest._id })).status).toBe(403)
    const create = await ownerAgent.post('/api/reservations').send({ ...payload, joinCode: '0042' })
    expect(create.status).toBe(201)
    expect(create.body.studentId).toBe(organizer._id)
    const path = `/api/reservations/${create.body._id}`
    expect((await anonymous.post(`${path}/join`).send({ joinCode: '0042' })).status).toBe(401)
    expect((await guestAgent.put(path).send({ ...payload, timeSlot: '10:00' })).status).toBe(403)
    expect((await guestAgent.delete(path)).status).toBe(403)

    const joined = await guestAgent.post(`${path}/join`).send({ joinCode: '0042' })
    expect(joined.status).toBe(200)
    expect(joined.body.participantIds).toEqual([guest._id])
    expect((await ownerAgent.delete(path)).status).toBe(204)
  })
})

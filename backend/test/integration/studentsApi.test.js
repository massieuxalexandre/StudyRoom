import request from 'supertest'
import { describe, it, expect } from 'vitest'
import app from '../../src/app.js'
import Student from '../../src/models/student.model.js'
import { setupTestDb, createRoom, createStudent, createReservation } from '../helpers/mongoTestDb.js'

setupTestDb()

const MISSING_ID = '507f1f77bcf86cd799439012'

describe('Students API (/api/students)', () => {
  it('supports full CRUD lifecycle with lowercase email normalization', async () => {
    const emptyList = await request(app).get('/api/students')
    expect(emptyList.status).toBe(200)
    expect(emptyList.body).toEqual([])

    const createdRes = await request(app)
      .post('/api/students')
      .send({ name: '  Alice Martin  ', email: '  Alice.Martin@ESILV.FR  ' })
    expect(createdRes.status).toBe(201)
    expect(createdRes.body).toMatchObject({
      name: 'Alice Martin',
      email: 'alice.martin@esilv.fr'
    })
    expect(createdRes.body._id).toMatch(/^[0-9a-f]{24}$/)
    expect(createdRes.body.createdAt).toBeDefined()
    expect(createdRes.body.updatedAt).toBeDefined()

    const studentId = createdRes.body._id

    const listRes = await request(app).get('/api/students')
    expect(listRes.status).toBe(200)
    expect(listRes.body).toHaveLength(1)

    const getRes = await request(app).get(`/api/students/${studentId}`)
    expect(getRes.status).toBe(200)
    expect(getRes.body.email).toBe('alice.martin@esilv.fr')

    const updateRes = await request(app)
      .put(`/api/students/${studentId}`)
      .send({ name: 'Alice M.', email: 'ALICE.M@ESILV.FR', _id: MISSING_ID })
    expect(updateRes.status).toBe(200)
    expect(updateRes.body._id).toBe(studentId)
    expect(updateRes.body.name).toBe('Alice M.')
    expect(updateRes.body.email).toBe('alice.m@esilv.fr')

    const deleteRes = await request(app).delete(`/api/students/${studentId}`)
    expect(deleteRes.status).toBe(204)
    expect(deleteRes.text).toBe('')

    const afterDelete = await request(app).get(`/api/students/${studentId}`)
    expect(afterDelete.status).toBe(404)
    expect(afterDelete.body).toEqual({ error: true, message: 'Student not found' })
  })

  it('returns 400 for invalid ObjectId, email, or name without mutating DB', async () => {
    const student = await createStudent({ name: 'Bob', email: 'bob@esilv.fr' })

    for (const method of ['get', 'put', 'delete']) {
      const res = await request(app)[method]('/api/students/invalid-id')
      expect(res.status).toBe(400)
      expect(res.body).toEqual({ error: true, message: 'Expected a valid ID' })
    }

    const badEmail = await request(app)
      .post('/api/students')
      .send({ name: 'Claire', email: 'not-an-email' })
    expect(badEmail.status).toBe(400)
    expect(badEmail.body).toEqual({ error: true, message: 'Invalid email' })

    const badUpdate = await request(app)
      .put(`/api/students/${student._id}`)
      .send({ name: '', email: 'bob@esilv.fr' })
    expect(badUpdate.status).toBe(400)
    expect(badUpdate.body.error).toBe(true)

    const listRes = await request(app).get('/api/students')
    expect(listRes.body).toHaveLength(1)
    expect(listRes.body[0]).toMatchObject({ name: 'Bob', email: 'bob@esilv.fr' })
  })

  it('returns 404 when getting, updating, or deleting a missing student', async () => {
    const getRes = await request(app).get(`/api/students/${MISSING_ID}`)
    expect(getRes.status).toBe(404)
    expect(getRes.body).toEqual({ error: true, message: 'Student not found' })

    const putRes = await request(app)
      .put(`/api/students/${MISSING_ID}`)
      .send({ name: 'Ghost', email: 'ghost@esilv.fr' })
    expect(putRes.status).toBe(404)
    expect(putRes.body).toEqual({ error: true, message: 'Student not found' })

    const delRes = await request(app).delete(`/api/students/${MISSING_ID}`)
    expect(delRes.status).toBe(404)
    expect(delRes.body).toEqual({ error: true, message: 'Student not found' })
  })

  it('blocks deletion with 409 while student has an active reservation and allows it afterwards', async () => {
    const room = await createRoom()
    const student = await createStudent()
    const reservation = await createReservation({
      roomId: room._id,
      studentId: student._id
    })

    const blockedDelete = await request(app).delete(`/api/students/${student._id}`)
    expect(blockedDelete.status).toBe(409)
    expect(blockedDelete.body).toEqual({
      error: true,
      message: "Cancel this student's reservations before deleting them"
    })

    const stillExists = await request(app).get(`/api/students/${student._id}`)
    expect(stillExists.status).toBe(200)

    const cancelRes = await request(app).delete(`/api/reservations/${reservation._id}`)
    expect(cancelRes.status).toBe(204)

    const allowedDelete = await request(app).delete(`/api/students/${student._id}`)
    expect(allowedDelete.status).toBe(204)
  })

  it('supports Student Mongoose query helper byEmail', async () => {
    await createStudent({ name: 'Alice', email: 'alice@esilv.fr' })
    await createStudent({ name: 'Bob', email: 'bob@esilv.fr' })

    const found = await Student.find().byEmail('  ALICE@ESILV.FR  ').lean()
    expect(found).toHaveLength(1)
    expect(found[0].name).toBe('Alice')
  })

  it('registers or reuses a @edu.devinci.fr student on POST /api/students/register and rejects other domains', async () => {
    const rejected = await request(app)
      .post('/api/students/register')
      .send({ name: 'Bob', email: 'bob@gmail.com' })
    expect(rejected.status).toBe(400)
    expect(rejected.body).toEqual({
      error: true,
      message: 'Email must end with @edu.devinci.fr'
    })

    const created = await request(app)
      .post('/api/students/register')
      .send({ name: '  Léa Bernard  ', email: 'LEA.BERNARD@EDU.DEVINCI.FR' })
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({
      name: 'Léa Bernard',
      email: 'lea.bernard@edu.devinci.fr'
    })

    const reused = await request(app)
      .post('/api/students/register')
      .send({ name: 'Léa Bernard', email: 'lea.bernard@edu.devinci.fr' })
    expect(reused.status).toBe(200)
    expect(reused.body._id).toBe(created.body._id)

    const allStudents = await request(app).get('/api/students')
    expect(allStudents.body).toHaveLength(1)
  })
})

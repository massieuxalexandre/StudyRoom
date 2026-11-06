import { beforeEach, describe, it, expect } from 'vitest'
import { api, resetData, createRoom, createStudent, createReservation } from './helpers/studyroom.js'

beforeEach(resetData)

describe('Students CRUD — DLNJP-14', () => {
  it('lists, creates, retrieves, updates and deletes a student', async () => {
    expect((await api.get('/api/students').expect(200)).body).toEqual([])
    const student = await createStudent()
    expect((await api.get(`/api/students/${student.id}`).expect(200)).body).toEqual(student)
    const updated = await api.put(`/api/students/${student.id}`).send({
      name: ' Bob ', email: ' BOB@EXAMPLE.COM ', id: 999, extra: 'ignored'
    }).expect(200)
    expect(updated.body).toEqual({ id: student.id, name: 'Bob', email: 'bob@example.com' })
    expect((await api.get('/api/students')).body).toEqual([updated.body])
    const deleted = await api.delete(`/api/students/${student.id}`).expect(204)
    expect(deleted.text).toBe('')
    await api.get(`/api/students/${student.id}`).expect(404)
    expect((await api.get('/api/students')).body).toEqual([])
    expect((await createStudent()).id).toBeGreaterThan(student.id)
  })

  it.each([
    {}, { name: 'Bob' }, { email: 'bob@example.com' },
    { name: '', email: 'bob@example.com' }, { name: false, email: 'bob@example.com' },
    { name: 'x'.repeat(121), email: 'bob@example.com' },
    { name: 'Bob', email: 'invalid' }, { name: 'Bob', email: null },
    { name: 'Bob', email: 'a'.repeat(121) }
  ])('rejects invalid POST and PUT data without changing the student: %j', async body => {
    const student = await createStudent()
    await api.post('/api/students').send(body).expect(400)
    const response = await api.put(`/api/students/${student.id}`).send(body).expect(400)
    expect(response.body).toMatchObject({ error: true, message: expect.any(String) })
    expect((await api.get('/api/students')).body).toEqual([student])
  })

  it.each(['0', '-1', 'abc', '1.5', '9007199254740992'])('rejects invalid path ID %s', async id => {
    for (const method of ['get', 'put', 'delete']) {
      await api[method](`/api/students/${id}`).send({ name: 'Bob', email: 'bob@example.com' }).expect(400)
    }
  })

  it('returns 404 for a missing student in GET, PUT and DELETE', async () => {
    await api.get('/api/students/999999').expect(404)
    await api.put('/api/students/999999').send({ name: 'Bob', email: 'bob@example.com' }).expect(404)
    await api.delete('/api/students/999999').expect(404)
  })

  it('protects a student until their reservation is cancelled', async () => {
    const room = await createRoom()
    const student = await createStudent()
    const reservation = await createReservation(room.id, student.id)
    await api.delete(`/api/students/${student.id}`).expect(409)
    expect((await api.get(`/api/students/${student.id}`)).body).toEqual(student)
    expect((await api.get(`/api/reservations/${reservation.id}`)).body).toEqual(reservation)
    await api.delete(`/api/reservations/${reservation.id}`).expect(204)
    await api.delete(`/api/students/${student.id}`).expect(204)
  })
})

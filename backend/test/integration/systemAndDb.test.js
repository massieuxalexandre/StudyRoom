import request from 'supertest'
import { MongoMemoryServer } from 'mongodb-memory-server'
import { describe, it, expect, beforeAll, afterAll, beforeEach, afterEach } from 'vitest'
import app from '../../src/app.js'
import { connectToDb, getDb, closeDb } from '../../src/db/mongo.js'

describe('System routes and 404 fallback', () => {
  it('GET / returns API identity payload', async () => {
    const res = await request(app).get('/')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, message: 'StudyRoom API' })
  })

  it('GET /api returns API identity payload for frontend proxy checks', async () => {
    const res = await request(app).get('/api')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true, message: 'StudyRoom API' })
  })

  it('GET /unknown returns 404 Route not found', async () => {
    const res = await request(app).get('/api/does-not-exist')
    expect(res.status).toBe(404)
    expect(res.body).toEqual({ error: true, message: 'Route not found' })
  })
})

describe('MongoDB connection module (src/db/mongo.js)', () => {
  let mongoServer
  let originalMongoUri

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create()
  })

  beforeEach(() => {
    originalMongoUri = process.env.MONGO_URI
  })

  afterEach(async () => {
    await closeDb()
    if (originalMongoUri === undefined) {
      delete process.env.MONGO_URI
    } else {
      process.env.MONGO_URI = originalMongoUri
    }
  })

  afterAll(async () => {
    if (mongoServer) {
      await mongoServer.stop()
    }
  })

  it('throws when MONGO_URI is missing and returns undefined from getDb() while disconnected', async () => {
    delete process.env.MONGO_URI
    expect(getDb()).toBeUndefined()
    await expect(connectToDb()).rejects.toThrow('Missing MONGO_URI environment variable')
    await expect(closeDb()).resolves.toBeUndefined()
  })

  it('connects, reuses active connection, exposes getDb(), and disconnects cleanly', async () => {
    process.env.MONGO_URI = mongoServer.getUri()

    const db = await connectToDb()
    expect(db).toBeDefined()
    expect(getDb()).toBe(db)

    const reusedDb = await connectToDb()
    expect(reusedDb).toBe(db)

    await closeDb()
    expect(getDb()).toBeUndefined()
  })
})

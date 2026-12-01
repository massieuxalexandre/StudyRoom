import { MongoClient } from 'mongodb'
import dotenv from 'dotenv'

dotenv.config({ quiet: true })

let client
let db

export async function connectToDb () {
  if (db) {
    return db
  }

  const uri = process.env.MONGO_URI
  if (!uri) {
    throw new Error('Missing MONGO_URI environment variable')
  }

  if (!client) {
    client = new MongoClient(uri)
  }

  await client.connect()
  const candidateDb = client.db()
  await candidateDb.command({ ping: 1 })
  db = candidateDb
  console.log('Connected to MongoDB:', db.databaseName)
  return db
}

export function getDb () {
  return db
}

export async function closeDb () {
  if (client) {
    await client.close()
    client = undefined
  }
  db = undefined
}

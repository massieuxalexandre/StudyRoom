import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config({ quiet: true })

export async function connectToDb () {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.db
  }

  const uri = process.env.MONGO_URI
  if (!uri) {
    throw new Error('Missing MONGO_URI environment variable')
  }

  await mongoose.connect(uri)
  await mongoose.connection.db.command({ ping: 1 })
  console.log('Connected to MongoDB:', mongoose.connection.name)
  return mongoose.connection.db
}

export function getDb () {
  return mongoose.connection.readyState === 1 ? mongoose.connection.db : undefined
}

export async function closeDb () {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect()
  }
}

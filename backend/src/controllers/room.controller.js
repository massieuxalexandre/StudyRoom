import Room from '../models/room.model.js'
import { validateRoomPayload } from '../utils/validation.js'

export async function listRooms (_req, res, next) {
  try {
    const rooms = await Room.find().lean()
    res.json(rooms)
  } catch (err) {
    next(err)
  }
}

export async function getRoomById (req, res, next) {
  try {
    const room = await Room.findById(req.params.id).lean()
    if (!room) {
      return res.status(404).json({ error: true, message: 'Room not found' })
    }
    res.json(room)
  } catch (err) {
    next(err)
  }
}

export async function createRoom (req, res, next) {
  try {
    const result = validateRoomPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const room = await Room.create(result.data)
    res.status(201).json(room)
  } catch (err) {
    next(err)
  }
}

export async function updateRoom (req, res, next) {
  try {
    const result = validateRoomPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const room = await Room.findById(req.params.id)
    if (!room) {
      return res.status(404).json({ error: true, message: 'Room not found' })
    }
    room.name = result.data.name
    room.capacity = result.data.capacity
    await room.save()
    res.json(room)
  } catch (err) {
    next(err)
  }
}

export async function deleteRoom (req, res, next) {
  try {
    const room = await Room.findByIdAndDelete(req.params.id)
    if (!room) {
      return res.status(404).json({ error: true, message: 'Room not found' })
    }
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

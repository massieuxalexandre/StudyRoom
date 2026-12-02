import Room from '../models/room.model.js'
import Reservation from '../models/reservation.model.js'
import { isValidObjectId, timeSlots, validateDateQuery } from '../utils/validation.js'

export async function getRoomAvailability (req, res, next) {
  try {
    const { roomId } = req.params
    if (!isValidObjectId(roomId)) {
      return res.status(400).json({ error: true, message: 'Expected a valid ID' })
    }

    const dateResult = validateDateQuery(req.query.date)
    if (!dateResult.valid) {
      return res.status(400).json({ error: true, message: dateResult.message })
    }

    const roomExists = await Room.exists({ _id: roomId })
    if (!roomExists) {
      return res.status(404).json({ error: true, message: 'Room not found' })
    }

    const booked = await Reservation.find()
      .forRoomAndDate(roomId, dateResult.date)
      .select('timeSlot')
      .lean()
    const bookedSlots = new Set(booked.map(item => item.timeSlot))

    res.json(timeSlots.map(timeSlot => ({
      timeSlot,
      available: !bookedSlots.has(timeSlot)
    })))
  } catch (err) {
    next(err)
  }
}

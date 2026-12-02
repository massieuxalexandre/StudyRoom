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
      .select('timeSlot isGroup')
      .lean()

    const slotMeta = new Map()
    for (const item of booked) {
      const current = slotMeta.get(item.timeSlot) || { count: 0, isGroup: false }
      current.count += 1
      if (item.isGroup) {
        current.isGroup = true
      }
      slotMeta.set(item.timeSlot, current)
    }

    res.json(timeSlots.map(timeSlot => {
      const info = slotMeta.get(timeSlot)
      if (!info) {
        return { timeSlot, available: true }
      }
      if (info.isGroup) {
        return { timeSlot, available: false, isGroup: true, participantCount: info.count }
      }
      return { timeSlot, available: false }
    }))
  } catch (err) {
    next(err)
  }
}

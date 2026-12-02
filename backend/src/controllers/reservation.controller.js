import Reservation from '../models/reservation.model.js'
import {
  validateJoinReservationPayload,
  validateReservationPayload
} from '../utils/validation.js'

export async function listReservations (_req, res, next) {
  try {
    const reservations = await Reservation.find().lean()
    res.json(reservations)
  } catch (err) {
    next(err)
  }
}

export async function getReservationById (req, res, next) {
  try {
    const reservation = await Reservation.findById(req.params.id).lean()
    if (!reservation) {
      return res.status(404).json({ error: true, message: 'Reservation not found' })
    }
    res.json(reservation)
  } catch (err) {
    next(err)
  }
}

export async function createReservation (req, res, next) {
  try {
    const result = validateReservationPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    if (result.data.groupCode) {
      const slotGroup = await Reservation.findOne({
        roomId: result.data.roomId,
        date: result.data.date,
        timeSlot: result.data.timeSlot,
        isGroup: true,
        groupCode: result.data.groupCode
      }).lean()
      if (!slotGroup) {
        const conflictOnSlot = await Reservation.exists({
          roomId: result.data.roomId,
          date: result.data.date,
          timeSlot: result.data.timeSlot
        })
        if (conflictOnSlot) {
          return res.status(409).json({
            error: true,
            message: 'This room slot is reserved; a valid group code is required to join'
          })
        }
        return res.status(404).json({
          error: true,
          message: 'Group reservation not found for this code'
        })
      }
    }
    const reservation = await Reservation.create(result.data)
    res.status(201).json(reservation)
  } catch (err) {
    next(err)
  }
}

export async function joinReservationByCode (req, res, next) {
  try {
    const result = validateJoinReservationPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }

    const hostReservation = await Reservation.findOne({
      isGroup: true,
      groupCode: result.data.groupCode
    }).lean()
    if (!hostReservation) {
      return res.status(404).json({
        error: true,
        message: 'Group reservation not found for this code'
      })
    }

    const reservation = await Reservation.create({
      roomId: hostReservation.roomId,
      studentId: result.data.studentId,
      date: hostReservation.date,
      timeSlot: hostReservation.timeSlot,
      isGroup: true,
      groupCode: hostReservation.groupCode
    })
    res.status(201).json(reservation)
  } catch (err) {
    next(err)
  }
}

export async function updateReservation (req, res, next) {
  try {
    const result = validateReservationPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const reservation = await Reservation.findById(req.params.id)
    if (!reservation) {
      return res.status(404).json({ error: true, message: 'Reservation not found' })
    }
    const {
      roomId,
      studentId,
      date,
      timeSlot,
      isGroup = false,
      groupCode = null
    } = result.data
    const sameSlot = (
      String(reservation.roomId) === String(roomId) &&
      reservation.date === date &&
      reservation.timeSlot === timeSlot
    )
    reservation.roomId = roomId
    reservation.studentId = studentId
    reservation.date = date
    reservation.timeSlot = timeSlot
    reservation.isGroup = isGroup
    if (!isGroup) {
      reservation.groupCode = null
    } else if (groupCode) {
      reservation.groupCode = groupCode
    } else if (!sameSlot) {
      reservation.groupCode = null
    }
    await reservation.save()
    res.json(reservation)
  } catch (err) {
    next(err)
  }
}

export async function deleteReservation (req, res, next) {
  try {
    const reservation = await Reservation.findByIdAndDelete(req.params.id)
    if (!reservation) {
      return res.status(404).json({ error: true, message: 'Reservation not found' })
    }
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

import Reservation from '../models/reservation.model.js'
import { joinReservation } from '../services/reservationJoining.js'
import { hashSecret } from '../utils/credentials.js'
import { isValidJoinCode, validateReservationPayload } from '../utils/validation.js'

function publicReservation ({ _id, roomId, studentId, date, timeSlot, participantIds, joinCodeHash, createdAt, updatedAt, __v }) {
  return { _id, roomId, studentId, date, timeSlot, participantIds: participantIds ?? [], joinable: Boolean(joinCodeHash), createdAt, updatedAt, __v }
}

function studentMayAct (body, student) {
  return body.studentId === undefined || student._id.toString() === String(body.studentId).toLowerCase()
}

function accountMismatch (res) {
  return res.status(403).json({ error: true, message: 'Use your own student account' })
}

export async function listReservations (_req, res, next) {
  try {
    const reservations = await Reservation.find().select('+joinCodeHash').lean()
    res.json(reservations.map(publicReservation))
  } catch (err) {
    next(err)
  }
}

export async function getReservationById (req, res, next) {
  try {
    const reservation = await Reservation.findById(req.params.id).select('+joinCodeHash').lean()
    if (!reservation) {
      return res.status(404).json({ error: true, message: 'Reservation not found' })
    }
    res.json(publicReservation(reservation))
  } catch (err) {
    next(err)
  }
}

export async function createReservation (req, res, next) {
  try {
    if (!studentMayAct(req.body, req.student)) return accountMismatch(res)
    const result = validateReservationPayload({ ...req.body, studentId: req.student._id.toString() })
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const { joinCode } = req.body
    if (joinCode !== undefined && !isValidJoinCode(joinCode)) {
      return res.status(400).json({ error: true, message: 'The reservation code must contain exactly four digits' })
    }
    if (joinCode !== undefined) result.data.joinCodeHash = await hashSecret(joinCode)
    const reservation = await Reservation.create(result.data)
    res.status(201).json(publicReservation(reservation))
  } catch (err) {
    next(err)
  }
}

export async function updateReservation (req, res, next) {
  try {
    if (!studentMayAct(req.body, req.student)) return accountMismatch(res)
    const result = validateReservationPayload({ ...req.body, studentId: req.student._id.toString() })
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const reservation = await Reservation.findById(req.params.id).select('+joinCodeHash')
    if (!reservation) {
      return res.status(404).json({ error: true, message: 'Reservation not found' })
    }
    if (!reservation.studentId.equals(req.student._id)) return accountMismatch(res)
    Object.assign(reservation, result.data)
    await reservation.save()
    res.json(publicReservation(reservation))
  } catch (err) {
    if (err.name === 'VersionError') {
      return res.status(409).json({ error: true, message: 'This reservation has changed. Refresh and try again' })
    }
    next(err)
  }
}

export async function addReservationParticipant (req, res, next) {
  try {
    if (!studentMayAct(req.body, req.student)) return accountMismatch(res)
    const { joinCode } = req.body
    if (!isValidJoinCode(joinCode)) {
      return res.status(400).json({ error: true, message: 'The reservation code must contain exactly four digits' })
    }
    const reservation = await joinReservation(req.params.id, req.student._id.toString(), joinCode)
    res.json(publicReservation(reservation))
  } catch (err) {
    if (err.retryAfter) res.set('Retry-After', String(err.retryAfter))
    next(err)
  }
}

export async function deleteReservation (req, res, next) {
  try {
    const reservation = await Reservation.findOneAndDelete({ _id: req.params.id, studentId: req.student._id })
    if (!reservation) {
      if (await Reservation.exists({ _id: req.params.id })) return accountMismatch(res)
      return res.status(404).json({ error: true, message: 'Reservation not found' })
    }
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}

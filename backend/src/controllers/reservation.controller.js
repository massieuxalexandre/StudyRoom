import Reservation from '../models/reservation.model.js'
import { validateReservationPayload } from '../utils/validation.js'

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
    const reservation = await Reservation.create(result.data)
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
    Object.assign(reservation, result.data)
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

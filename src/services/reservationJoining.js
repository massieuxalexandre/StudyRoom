import Reservation from '../models/reservation.model.js'
import Room from '../models/room.model.js'
import Student from '../models/student.model.js'
import { matchesSecret } from '../utils/credentials.js'

const attemptLimit = 5
const attemptWindowSeconds = 300

function joinError (status, message) {
  return Object.assign(new Error(message), { status })
}

async function verifyJoinCode ({ _id, joinCodeHash }, code) {
  const now = new Date()
  const endsAt = new Date(now.getTime() + attemptWindowSeconds * 1000)
  const activeWindow = { $gt: ['$joinWindowEndsAt', now] }
  // Count an attempt before verifying the code so concurrent requests share the same limit.
  const attempt = await Reservation.findOneAndUpdate({
    _id,
    joinCodeHash,
    $or: [{ joinWindowEndsAt: { $exists: false } }, { joinWindowEndsAt: { $lte: now } }, { joinAttempts: { $lt: attemptLimit } }]
  }, [{
    $set: {
      joinWindowEndsAt: { $cond: [activeWindow, '$joinWindowEndsAt', endsAt] },
      joinAttempts: { $cond: [activeWindow, { $add: ['$joinAttempts', 1] }, 1] }
    }
  }], { returnDocument: 'after', timestamps: false, updatePipeline: true }).select('+joinWindowEndsAt').lean()

  if (!attempt) {
    const error = joinError(429, 'Too many code attempts. Try again in a few minutes')
    error.retryAfter = attemptWindowSeconds
    throw error
  }
  if (!await matchesSecret(code, joinCodeHash)) throw joinError(403, 'Incorrect reservation code')

  // Correct codes do not exhaust the shared attempt budget.
  await Reservation.updateOne({ _id, joinWindowEndsAt: attempt.joinWindowEndsAt }, { $inc: { joinAttempts: -1 } }, { timestamps: false })
}

function hasParticipant (reservation, studentId) {
  return reservation.studentId.equals(studentId) || reservation.participantIds?.some(id => id.equals(studentId))
}

export async function joinReservation (id, studentId, code) {
  const reservation = await Reservation.findById(id).select('+joinCodeHash').lean()
  if (!reservation) throw joinError(404, 'Reservation not found')
  if (!reservation.joinCodeHash) throw joinError(403, 'This reservation does not accept participants')

  await verifyJoinCode(reservation, code)
  if (hasParticipant(reservation, studentId)) return reservation

  const [student, room] = await Promise.all([
    Student.exists({ _id: studentId }),
    Room.findById(reservation.roomId).select('capacity').lean()
  ])
  if (!student) throw joinError(404, 'Student not found')
  if (!room) throw joinError(404, 'Room not found')

  const filter = { _id: id, roomId: reservation.roomId, date: reservation.date, timeSlot: reservation.timeSlot }
  const joined = await Reservation.findOneAndUpdate({
    ...filter,
    studentId: { $ne: studentId },
    participantIds: { $ne: studentId },
    $expr: { $lt: [{ $size: { $ifNull: ['$participantIds', []] } }, room.capacity - 1] }
  }, { $addToSet: { participantIds: studentId }, $inc: { __v: 1 } }, { returnDocument: 'after' }).select('+joinCodeHash').lean()
  if (joined) return joined

  const current = await Reservation.findOne(filter).select('+joinCodeHash').lean()
  if (!current) throw joinError(409, 'This reservation has changed. Refresh and try again')
  if (hasParticipant(current, studentId)) return current
  throw joinError(409, 'The room has no seats left')
}

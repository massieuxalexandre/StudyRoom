import mongoose from 'mongoose'
import { generateGroupCode, isValidDate, timeSlots } from '../utils/validation.js'

const reservationSchema = new mongoose.Schema(
  {
    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: true
    },
    date: {
      type: String,
      required: [true, 'date must use YYYY-MM-DD'],
      validate: {
        validator: isValidDate,
        message: 'Invalid date'
      }
    },
    timeSlot: {
      type: String,
      required: [true, 'Invalid timeSlot'],
      enum: {
        values: timeSlots,
        message: 'Invalid timeSlot'
      }
    },
    isGroup: {
      type: Boolean,
      default: false
    },
    groupCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: null
    }
  },
  {
    timestamps: true,
    collection: 'reservations'
  }
)

reservationSchema.index(
  { roomId: 1, date: 1, timeSlot: 1, studentId: 1 },
  { unique: true }
)
reservationSchema.index(
  { roomId: 1, date: 1, timeSlot: 1 },
  { unique: true, partialFilterExpression: { isGroup: false } }
)

reservationSchema.query.forRoomAndDate = function (roomId, date) {
  return this.where({ roomId, date })
}

reservationSchema.query.forStudent = function (studentId) {
  return this.where({ studentId })
}

async function allocateUniqueGroupCode (ReservationModel) {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const candidate = generateGroupCode(6)
    const taken = await ReservationModel.exists({ groupCode: candidate })
    if (!taken) {
      return candidate
    }
  }
  return generateGroupCode(8)
}

reservationSchema.pre('save', async function () {
  const room = await mongoose.model('Room').findById(this.roomId).select('capacity').lean()
  if (!room) {
    const err = new Error('Room not found')
    err.status = 404
    throw err
  }

  const studentExists = await mongoose.model('Student').exists({ _id: this.studentId })
  if (!studentExists) {
    const err = new Error('Student not found')
    err.status = 404
    throw err
  }

  const ReservationModel = mongoose.model('Reservation')
  const existingInSlot = await ReservationModel.find({
    _id: { $ne: this._id },
    roomId: this.roomId,
    date: this.date,
    timeSlot: this.timeSlot
  }).select('studentId isGroup groupCode').lean()

  if (existingInSlot.length === 0) {
    if (this.isGroup) {
      if (!this.groupCode) {
        this.groupCode = await allocateUniqueGroupCode(ReservationModel)
      }
    } else {
      this.groupCode = null
    }
    return
  }

  const sameStudent = existingInSlot.some(
    (entry) => String(entry.studentId) === String(this.studentId)
  )
  if (sameStudent) {
    const err = new Error('Student already has a reservation for this room, date, and time slot')
    err.status = 409
    throw err
  }

  const firstExisting = existingInSlot[0]
  if (!firstExisting.isGroup) {
    const err = new Error('This room is already reserved for this date and time slot')
    err.status = 409
    throw err
  }

  if (!this.groupCode || this.groupCode !== firstExisting.groupCode) {
    const err = new Error('This room slot is reserved; a valid group code is required to join')
    err.status = 409
    throw err
  }

  if (existingInSlot.length + 1 > room.capacity) {
    const err = new Error('This room has reached its maximum capacity for this time slot')
    err.status = 409
    throw err
  }

  this.isGroup = true
  this.groupCode = firstExisting.groupCode
})

const Reservation = mongoose.models.Reservation || mongoose.model('Reservation', reservationSchema, 'reservations')

export default Reservation

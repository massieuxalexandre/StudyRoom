import mongoose from 'mongoose'
import { isValidDate, timeSlots } from '../utils/validation.js'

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
    }
  },
  {
    timestamps: true,
    collection: 'reservations'
  }
)

reservationSchema.index({ roomId: 1, date: 1, timeSlot: 1 }, { unique: true })

reservationSchema.query.forRoomAndDate = function (roomId, date) {
  return this.where({ roomId, date })
}

reservationSchema.query.forStudent = function (studentId) {
  return this.where({ studentId })
}

reservationSchema.pre('save', async function () {
  const roomExists = await mongoose.model('Room').exists({ _id: this.roomId })
  if (!roomExists) {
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

  const conflict = await mongoose.model('Reservation').exists({
    _id: { $ne: this._id },
    roomId: this.roomId,
    date: this.date,
    timeSlot: this.timeSlot
  })
  if (conflict) {
    const err = new Error('This room is already reserved for this date and time slot')
    err.status = 409
    throw err
  }
})

const Reservation = mongoose.models.Reservation || mongoose.model('Reservation', reservationSchema, 'reservations')

export default Reservation

import mongoose from 'mongoose'

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name must contain between 1 and 120 characters'],
      trim: true,
      minlength: [1, 'name must contain between 1 and 120 characters'],
      maxlength: [120, 'name must contain between 1 and 120 characters']
    },
    email: {
      type: String,
      required: [true, 'email must contain between 1 and 120 characters'],
      trim: true,
      lowercase: true,
      minlength: [1, 'email must contain between 1 and 120 characters'],
      maxlength: [120, 'email must contain between 1 and 120 characters'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Invalid email']
    }
  },
  {
    timestamps: true,
    collection: 'students'
  }
)

studentSchema.query.byEmail = function (email) {
  return this.where({ email: String(email).trim().toLowerCase() })
}

studentSchema.pre('save', function () {
  if (typeof this.name === 'string') {
    this.name = this.name.trim()
  }
  if (typeof this.email === 'string') {
    this.email = this.email.trim().toLowerCase()
  }
})

studentSchema.pre('findOneAndDelete', async function () {
  const doc = await this.model.findOne(this.getFilter()).select('_id').lean()
  if (!doc) return

  const hasReservation = await mongoose.model('Reservation').exists({ studentId: doc._id })
  if (hasReservation) {
    const err = new Error('Cancel this student\'s reservations before deleting them')
    err.status = 409
    throw err
  }
})

const Student = mongoose.models.Student || mongoose.model('Student', studentSchema, 'students')

export default Student

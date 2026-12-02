import mongoose from 'mongoose'
import { defaultStudentPassword, hashSecret } from '../utils/credentials.js'
import { isStudentEmail, isStudyYear, studentEmailError, studentSchools } from '../utils/validation.js'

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
      unique: true,
      validate: [isStudentEmail, studentEmailError]
    },
    passwordHash: { type: String, select: false },
    school: { type: String, enum: studentSchools },
    studyYear: { type: Number, validate: [isStudyYear, 'Choose a study year between 1 and 5'] }
  },
  {
    timestamps: true,
    collection: 'students',
    toJSON: {
      transform (_doc, student) {
        delete student.passwordHash
        return student
      }
    }
  }
)

studentSchema.query.byEmail = function (email) {
  return this.where({ email: String(email).trim().toLowerCase() })
}

studentSchema.pre('save', async function () {
  if (typeof this.name === 'string') {
    this.name = this.name.trim()
  }
  if (typeof this.email === 'string') {
    this.email = this.email.trim().toLowerCase()
  }
  if (this.isNew) this.passwordHash = await hashSecret(defaultStudentPassword)
})

studentSchema.pre('findOneAndDelete', async function () {
  const doc = await this.model.findOne(this.getFilter()).select('_id').lean()
  if (!doc) return

  const hasReservation = await mongoose.model('Reservation').findOne().forStudent(doc._id).select('_id').lean()
  if (hasReservation) {
    const err = new Error('Cancel this student\'s reservations before deleting them')
    err.status = 409
    throw err
  }
})

const Student = mongoose.models.Student || mongoose.model('Student', studentSchema, 'students')

export default Student

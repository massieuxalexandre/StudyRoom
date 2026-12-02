import mongoose from 'mongoose'

const sessionSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Student', required: true },
  expiresAt: { type: Date, required: true, expires: 0 }
}, { versionKey: false })

export default mongoose.models.StudentSession || mongoose.model('StudentSession', sessionSchema)

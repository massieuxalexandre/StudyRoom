import mongoose from 'mongoose'

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name must contain between 1 and 120 characters'],
      trim: true,
      minlength: [1, 'name must contain between 1 and 120 characters'],
      maxlength: [120, 'name must contain between 1 and 120 characters']
    },
    capacity: {
      type: Number,
      required: [true, 'capacity must be an integer between 1 and 1000'],
      min: [1, 'capacity must be an integer between 1 and 1000'],
      max: [1000, 'capacity must be an integer between 1 and 1000'],
      validate: {
        validator: Number.isInteger,
        message: 'capacity must be an integer between 1 and 1000'
      }
    }
  },
  {
    timestamps: true,
    collection: 'rooms'
  }
)

roomSchema.query.byMinCapacity = function (min) {
  return this.where('capacity').gte(min)
}

roomSchema.query.byName = function (name) {
  return this.where({ name: String(name).trim() })
}

roomSchema.pre('save', function () {
  if (typeof this.name === 'string') {
    this.name = this.name.trim()
  }
})

roomSchema.pre('findOneAndDelete', async function () {
  const doc = await this.model.findOne(this.getFilter()).select('_id').lean()
  if (!doc) return

  const hasReservation = await mongoose.model('Reservation').exists({ roomId: doc._id })
  if (hasReservation) {
    const err = new Error('Cancel this room\'s reservations before deleting it')
    err.status = 409
    throw err
  }
})

const Room = mongoose.models.Room || mongoose.model('Room', roomSchema, 'rooms')

export default Room

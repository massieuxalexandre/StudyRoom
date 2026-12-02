import app from './app.js'
import { connectToDb } from './db/mongo.js'
import Reservation from './models/reservation.model.js'

const port = Number(process.env.PORT || 3000)

async function start () {
  await connectToDb()
  await Reservation.syncIndexes()
  app.listen(port, () => console.log(`API running at http://localhost:${port}`))
}

start().catch(err => {
  console.error(err.message)
  process.exit(1)
})

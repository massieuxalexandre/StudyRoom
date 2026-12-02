import app from './app.js'
import { connectToDb } from './db/mongo.js'

const port = Number(process.env.PORT || 3000)
const host = process.env.HOST

async function start () {
  await connectToDb()
  app.listen(port, host, () => console.log(`API running at http://localhost:${port}`))
}

start().catch(err => {
  console.error(err.message)
  process.exit(1)
})

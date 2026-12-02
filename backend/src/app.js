/**
 * Express app configuration.
 * Responsibilities:
 *  - JSON body parsing and security headers
 *  - Mount MVC routers (system, rooms, students, reservations)
 *  - 404 fallback and global error handler
 */
import express from 'express'
import systemRoutes from './routes/system.routes.js'
import roomRoutes from './routes/room.routes.js'
import studentRoutes from './routes/student.routes.js'
import reservationRoutes from './routes/reservation.routes.js'
import { errorHandler } from './utils/errorHandler.js'

const app = express()
app.disable('x-powered-by')
app.use(express.json({ limit: '100kb' }))
app.use((req, _res, next) => {
  req.body ??= {}
  next()
})

app.use('/', systemRoutes)
app.use('/api/rooms', roomRoutes)
app.use('/api/students', studentRoutes)
app.use('/api/reservations', reservationRoutes)

// Global error middleware last
app.use((_req, res) => res.status(404).json({ error: true, message: 'Route not found' }))
app.use(errorHandler)

export default app

import { Router } from 'express'
import { getSession, login, logout, register } from '../controllers/auth.controller.js'

const router = Router()
router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
router.post('/login', login)
router.post('/register', register)
router.get('/session', getSession)
router.delete('/session', logout)

export default router

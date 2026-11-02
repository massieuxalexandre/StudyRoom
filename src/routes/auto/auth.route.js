import { Router } from 'express'
import { randomBytes } from 'node:crypto'
import { pool } from '../../db/pool.js'
import { config } from '../../config.js'
import { authenticate } from '../../middleware/auth.js'
import { hashPassword, hashToken, verifyPassword } from '../../services/passwords.js'
import { asyncRoute, httpError } from '../../utils/http.js'
import { text } from '../../utils/validation.js'

const router = Router()
// Use the same password derivation cost for unknown and known accounts.
const dummyHash = hashPassword(randomBytes(32).toString('hex'))

router.post('/api/auth/login', asyncRoute(async (req, res) => {
  const email = text(req.body.email, 'email', 254).toLowerCase()
  const password = req.body.password
  if (typeof password !== 'string' || !password.length || password.length > 1024) {
    throw httpError(400, 'password must contain between 1 and 1024 characters')
  }
  const [users] = await pool.execute('SELECT * FROM users WHERE email = ?', [email])
  const user = users[0]
  const valid = await verifyPassword(password, user ? user.passwordHash : await dummyHash)
  if (!user || !valid) throw httpError(401, 'Invalid email or password')
  const token = randomBytes(32).toString('hex')
  const expiresAt = new Date(Date.now() + config.sessionTtlHours * 3600000)
  await pool.execute('INSERT INTO sessions (tokenHash, userId, expiresAt) VALUES (?, ?, ?)', [hashToken(token), user.userId, expiresAt])
  res.set('Cache-Control', 'no-store').json({
    token,
    expiresAt: expiresAt.toISOString(),
    user: { userId: user.userId, name: user.name, email: user.email, role: user.role }
  })
}))

router.post('/api/auth/logout', authenticate, asyncRoute(async (req, res) => {
  await pool.execute('DELETE FROM sessions WHERE tokenHash = ?', [req.tokenHash])
  res.sendStatus(204)
}))

export default router

import { pool } from '../db/pool.js'
import { asyncRoute, httpError } from '../utils/http.js'
import { hashToken } from '../services/passwords.js'

export const authenticate = asyncRoute(async (req, _res, next) => {
  const match = /^Bearer ([a-f0-9]{64})$/i.exec(req.get('Authorization') || '')
  if (!match) throw httpError(401, 'Authentication required')
  req.tokenHash = hashToken(match[1])
  const [users] = await pool.execute(
    `SELECT u.userId, u.name, u.email, u.role FROM sessions s
     JOIN users u ON u.userId = s.userId
     WHERE s.tokenHash = ? AND s.expiresAt > UTC_TIMESTAMP()`, [req.tokenHash]
  )
  if (!users.length) throw httpError(401, 'Session expired or invalid')
  req.user = users[0]
  next()
})

export function requireAdmin (req, _res, next) {
  if (req.user.role !== 'admin') return next(httpError(403, 'Administrator access required'))
  next()
}

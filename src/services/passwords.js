import { randomBytes, scrypt, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'

const deriveKey = promisify(scrypt)

export async function hashPassword (password) {
  const salt = randomBytes(16).toString('hex')
  const key = await deriveKey(password, salt, 64)
  return `scrypt:${salt}:${key.toString('hex')}`
}

export async function verifyPassword (password, hash) {
  const [, salt, encodedKey] = hash.split(':')
  const key = await deriveKey(password, salt, 64)
  return timingSafeEqual(key, Buffer.from(encodedKey, 'hex'))
}

export function hashToken (token) {
  return createHash('sha256').update(token).digest('hex')
}

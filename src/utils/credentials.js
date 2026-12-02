import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const deriveKey = promisify(scrypt)
export const defaultStudentPassword = '1234'

export async function hashSecret (secret) {
  const salt = randomBytes(16).toString('hex')
  const key = await deriveKey(secret, salt, 32)
  return `${salt}:${key.toString('hex')}`
}

export async function matchesSecret (secret, storedHash) {
  const [salt, hash] = storedHash.split(':')
  const key = await deriveKey(secret, salt, 32)
  return timingSafeEqual(key, Buffer.from(hash, 'hex'))
}

import crypto from 'node:crypto'

export const timeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/
const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DEVINCI_EMAIL_REGEX = /^[^\s@]+@edu\.devinci\.fr$/
const GROUP_CODE_REGEX = /^[A-Z0-9]{4,16}$/
const GROUP_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateGroupCode (length = 6) {
  const bytes = crypto.randomBytes(length)
  let code = ''
  for (let i = 0; i < length; i += 1) {
    code += GROUP_CODE_ALPHABET[bytes[i] % GROUP_CODE_ALPHABET.length]
  }
  return code
}

export function isValidObjectId (value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value)
}

export function isValidDate (value) {
  if (typeof value !== 'string' || !DATE_FORMAT_REGEX.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function validateDateQuery (date) {
  if (typeof date !== 'string' || !DATE_FORMAT_REGEX.test(date)) {
    return { valid: false, message: 'date must use YYYY-MM-DD' }
  }
  if (!isValidDate(date)) {
    return { valid: false, message: 'Invalid date' }
  }
  return { valid: true, date }
}

export function validateRoomPayload (body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (!name || name.length > 120) {
    return { valid: false, message: 'name must contain between 1 and 120 characters' }
  }

  const capacity = body?.capacity
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) {
    return { valid: false, message: 'capacity must be an integer between 1 and 1000' }
  }

  return { valid: true, data: { name, capacity } }
}

export function validateStudentPayload (body) {
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (!name || name.length > 120) {
    return { valid: false, message: 'name must contain between 1 and 120 characters' }
  }

  const rawEmail = typeof body?.email === 'string' ? body.email.trim() : ''
  if (!rawEmail || rawEmail.length > 120) {
    return { valid: false, message: 'email must contain between 1 and 120 characters' }
  }

  const email = rawEmail.toLowerCase()
  if (!EMAIL_REGEX.test(email)) {
    return { valid: false, message: 'Invalid email' }
  }

  return { valid: true, data: { name, email } }
}

export function validateDeVinciStudentPayload (body) {
  const result = validateStudentPayload(body)
  if (!result.valid) {
    return result
  }

  if (!DEVINCI_EMAIL_REGEX.test(result.data.email)) {
    return { valid: false, message: 'Email must end with @edu.devinci.fr' }
  }

  return result
}

export function validateReservationPayload (body) {
  const roomId = body?.roomId
  const studentId = body?.studentId
  if (!isValidObjectId(roomId) || !isValidObjectId(studentId)) {
    return { valid: false, message: 'Expected a valid ID' }
  }

  const dateResult = validateDateQuery(body?.date)
  if (!dateResult.valid) {
    return dateResult
  }

  const timeSlot = body?.timeSlot
  if (!timeSlots.includes(timeSlot)) {
    return { valid: false, message: 'Invalid timeSlot' }
  }

  const data = { roomId, studentId, date: dateResult.date, timeSlot }
  if (body?.isGroup !== undefined) {
    if (typeof body.isGroup !== 'boolean') {
      return { valid: false, message: 'isGroup must be a boolean' }
    }
    data.isGroup = body.isGroup
  }

  if (body?.groupCode !== undefined && body?.groupCode !== null && body?.groupCode !== '') {
    if (typeof body.groupCode !== 'string') {
      return { valid: false, message: 'Invalid groupCode' }
    }
    const normalizedCode = body.groupCode.trim().toUpperCase()
    if (!GROUP_CODE_REGEX.test(normalizedCode)) {
      return { valid: false, message: 'Invalid groupCode' }
    }
    data.groupCode = normalizedCode
    data.isGroup = true
  }

  return { valid: true, data }
}

export function validateJoinReservationPayload (body) {
  const studentId = body?.studentId
  if (!isValidObjectId(studentId)) {
    return { valid: false, message: 'Expected a valid ID' }
  }

  const rawCode = typeof body?.groupCode === 'string' ? body.groupCode.trim().toUpperCase() : ''
  if (!GROUP_CODE_REGEX.test(rawCode)) {
    return { valid: false, message: 'Invalid groupCode' }
  }

  return {
    valid: true,
    data: { studentId, groupCode: rawCode }
  }
}

export function validateObjectIdParam (paramName = 'id') {
  return (req, res, next) => {
    if (!isValidObjectId(req.params[paramName])) {
      return res.status(400).json({ error: true, message: 'Expected a valid ID' })
    }
    next()
  }
}

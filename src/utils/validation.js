export const timeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']

const OBJECT_ID_REGEX = /^[0-9a-fA-F]{24}$/
const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}$/
const STUDENT_EMAIL_REGEX = /^[a-z]+(?:-[a-z]+)*\.[a-z]+(?:-[a-z]+)*@edu\.devinci\.fr$/
export const studentEmailError = 'Use a prenom.nom@edu.devinci.fr email address'
export const studentSchools = ['EMLV', 'ESILV']

export function isStudentEmail (email) {
  return typeof email === 'string' && email.length <= 120 && STUDENT_EMAIL_REGEX.test(email)
}

export function isStudyYear (year) {
  return Number.isInteger(year) && year >= 1 && year <= 5
}

export function isValidObjectId (value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value)
}

export function isValidJoinCode (value) {
  return typeof value === 'string' && /^[0-9]{4}$/.test(value)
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
  if (!isStudentEmail(email)) {
    return { valid: false, message: studentEmailError }
  }

  return { valid: true, data: { name, email } }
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

  return {
    valid: true,
    data: { roomId, studentId, date: dateResult.date, timeSlot }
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

import { TIME_SLOTS } from './apiClient.js'

const DATE_FORMAT_REGEX = /^\d{4}-\d{2}-\d{2}$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const DEVINCI_EMAIL_REGEX = /^[^\s@]+@edu\.devinci\.fr$/i
const INTEGER_REGEX = /^\d+$/
const GROUP_CODE_REGEX = /^[A-Z0-9]{4,16}$/

export function normalizeGroupCode (value) {
  return String(value ?? '').trim().toUpperCase()
}

export function isValidCalendarDate (value) {
  if (typeof value !== 'string' || !DATE_FORMAT_REGEX.test(value)) {
    return false
  }
  const parsed = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value
}

export function validateRoomField (field, value) {
  if (field === 'name') {
    const trimmed = typeof value === 'string' ? value.trim() : ''
    if (trimmed.length < 1 || trimmed.length > 120) {
      return 'Room name must contain between 1 and 120 characters.'
    }
    return ''
  }

  if (field === 'capacity') {
    const raw = String(value ?? '').trim()
    if (!raw || !INTEGER_REGEX.test(raw)) {
      return 'Capacity must be an integer between 1 and 1000.'
    }
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
      return 'Capacity must be between 1 and 1000 seats.'
    }
    return ''
  }

  return ''
}

export function validateRoomForm (values) {
  const errors = {}
  for (const field of ['name', 'capacity']) {
    const message = validateRoomField(field, values[field])
    if (message) errors[field] = message
  }
  return errors
}

export function validateStudentField (field, value) {
  if (field === 'name') {
    const trimmed = typeof value === 'string' ? value.trim() : ''
    if (trimmed.length < 1 || trimmed.length > 120) {
      return 'Student name must contain between 1 and 120 characters.'
    }
    return ''
  }

  if (field === 'email') {
    const trimmed = typeof value === 'string' ? value.trim() : ''
    if (trimmed.length < 1 || trimmed.length > 120) {
      return 'Email address must contain between 1 and 120 characters.'
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Please enter a valid email address (e.g. name@edu.devinci.fr).'
    }
    return ''
  }

  return ''
}

export function validateDeVinciEmail (value) {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  if (trimmed.length < 1 || trimmed.length > 120) {
    return 'University email must contain between 1 and 120 characters.'
  }
  if (!DEVINCI_EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a university email ending with @edu.devinci.fr (e.g. firstname.lastname@edu.devinci.fr).'
  }
  return ''
}

export function validateDeVinciStudentField (field, value) {
  if (field === 'email') {
    return validateDeVinciEmail(value)
  }
  return validateStudentField(field, value)
}

export function validateDeVinciStudentForm (values) {
  const errors = {}
  for (const field of ['name', 'email']) {
    const message = validateDeVinciStudentField(field, values[field])
    if (message) errors[field] = message
  }
  return errors
}

export function validateStudentForm (values) {
  const errors = {}
  for (const field of ['name', 'email']) {
    const message = validateStudentField(field, values[field])
    if (message) errors[field] = message
  }
  return errors
}

export function validateReservationField (field, value) {
  if (field === 'roomId') {
    if (!String(value ?? '').trim()) {
      return 'Please select a room.'
    }
    return ''
  }

  if (field === 'studentId') {
    if (!String(value ?? '').trim()) {
      return 'Please select a student.'
    }
    return ''
  }

  if (field === 'date') {
    const raw = String(value ?? '').trim()
    if (!DATE_FORMAT_REGEX.test(raw) || !isValidCalendarDate(raw)) {
      return 'Please enter a valid calendar date in YYYY-MM-DD format.'
    }
    return ''
  }

  if (field === 'timeSlot') {
    if (!TIME_SLOTS.includes(value)) {
      return 'Please select a valid time slot.'
    }
    return ''
  }

  return ''
}

export function validateReservationForm (values) {
  const errors = {}
  for (const field of ['roomId', 'studentId', 'date', 'timeSlot']) {
    const message = validateReservationField(field, values[field])
    if (message) errors[field] = message
  }
  return errors
}

export function validateJoinField (field, value) {
  if (field === 'groupCode') {
    const normalized = normalizeGroupCode(value)
    if (!normalized) {
      return 'Please enter an invite code.'
    }
    if (!GROUP_CODE_REGEX.test(normalized)) {
      return 'Invite code must contain between 4 and 16 alphanumeric characters (e.g. K7M4P2).'
    }
    return ''
  }

  if (field === 'studentId') {
    if (!String(value ?? '').trim()) {
      return 'Please select a student.'
    }
    return ''
  }

  return ''
}

export function validateJoinForm (values) {
  const errors = {}
  for (const field of ['groupCode', 'studentId']) {
    const message = validateJoinField(field, values[field])
    if (message) errors[field] = message
  }
  return errors
}

const KNOWN_API_ERRORS = {
  'Cancel this room\'s reservations before deleting it':
    'Cannot delete: cancel this room\'s reservations first.',
  'Cancel this student\'s reservations before deleting them':
    'Cannot delete: cancel this student\'s reservations first.',
  'This room is already reserved for this date and time slot':
    'Booking conflict: this room is already reserved for this date and time slot.',
  'This room slot is reserved; a valid group code is required to join':
    'This slot is already reserved for a group: a valid invite code is required to join.',
  'Group reservation not found for this code':
    'No group reservation found for this invite code.',
  'Student already has a reservation for this room, date, and time slot':
    'This student already has a reservation for this room, date, and time slot.',
  'This room has reached its maximum capacity for this time slot':
    'This room has reached its maximum capacity for this time slot.',
  'Invalid groupCode':
    'Invalid invite code: use between 4 and 16 alphanumeric characters.',
  'Room not found':
    'The selected room could not be found.',
  'Student not found':
    'The selected student could not be found.',
  'Email must end with @edu.devinci.fr':
    'Please enter a university email ending with @edu.devinci.fr (e.g. firstname.lastname@edu.devinci.fr).',
  'name must contain between 1 and 120 characters':
    'Full name must contain between 1 and 120 characters.',
  'email must contain between 1 and 120 characters':
    'Email address must contain between 1 and 120 characters.',
  'Invalid email':
    'Please enter a valid email address.'
}

export function formatApiErrorMessage (err, fallback = 'An error occurred.') {
  const rawMessage = err?.message || ''
  if (KNOWN_API_ERRORS[rawMessage]) {
    return KNOWN_API_ERRORS[rawMessage]
  }
  return rawMessage || fallback
}

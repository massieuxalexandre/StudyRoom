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
      return 'Le nom de la salle doit contenir entre 1 et 120 caractères.'
    }
    return ''
  }

  if (field === 'capacity') {
    const raw = String(value ?? '').trim()
    if (!raw || !INTEGER_REGEX.test(raw)) {
      return 'La capacité doit être un nombre entier entre 1 et 1000.'
    }
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > 1000) {
      return 'La capacité doit être comprise entre 1 et 1000 places.'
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
      return 'Le nom de l\'étudiant doit contenir entre 1 et 120 caractères.'
    }
    return ''
  }

  if (field === 'email') {
    const trimmed = typeof value === 'string' ? value.trim() : ''
    if (trimmed.length < 1 || trimmed.length > 120) {
      return 'L\'adresse email doit contenir entre 1 et 120 caractères.'
    }
    if (!EMAIL_REGEX.test(trimmed)) {
      return 'Veuillez saisir une adresse email valide (ex. nom@edu.devinci.fr).'
    }
    return ''
  }

  return ''
}

export function validateDeVinciEmail (value) {
  const trimmed = typeof value === 'string' ? value.trim() : ''
  if (trimmed.length < 1 || trimmed.length > 120) {
    return 'L\'adresse email universitaire doit contenir entre 1 et 120 caractères.'
  }
  if (!DEVINCI_EMAIL_REGEX.test(trimmed)) {
    return 'Veuillez saisir une adresse email universitaire se terminant par @edu.devinci.fr (ex. prenom.nom@edu.devinci.fr).'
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
      return 'Veuillez sélectionner une salle.'
    }
    return ''
  }

  if (field === 'studentId') {
    if (!String(value ?? '').trim()) {
      return 'Veuillez sélectionner un étudiant.'
    }
    return ''
  }

  if (field === 'date') {
    const raw = String(value ?? '').trim()
    if (!DATE_FORMAT_REGEX.test(raw) || !isValidCalendarDate(raw)) {
      return 'Veuillez saisir une date calendaire valide au format AAAA-MM-JJ.'
    }
    return ''
  }

  if (field === 'timeSlot') {
    if (!TIME_SLOTS.includes(value)) {
      return 'Veuillez sélectionner un créneau horaire valide.'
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
      return 'Veuillez saisir un code d\'invitation.'
    }
    if (!GROUP_CODE_REGEX.test(normalized)) {
      return 'Le code d\'invitation doit contenir entre 4 et 16 caractères alphanumériques (ex. K7M4P2).'
    }
    return ''
  }

  if (field === 'studentId') {
    if (!String(value ?? '').trim()) {
      return 'Veuillez sélectionner un étudiant.'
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
    'Suppression impossible : annulez d\'abord les réservations associées à cette salle.',
  'Cancel this student\'s reservations before deleting them':
    'Suppression impossible : annulez d\'abord les réservations associées à cet étudiant.',
  'This room is already reserved for this date and time slot':
    'Conflit de réservation : cette salle est déjà réservée pour cette date et ce créneau.',
  'This room slot is reserved; a valid group code is required to join':
    'Ce créneau est déjà réservé en groupe : un code d\'invitation valide est requis pour le rejoindre.',
  'Group reservation not found for this code':
    'Aucune réservation de groupe trouvée pour ce code d\'invitation.',
  'Student already has a reservation for this room, date, and time slot':
    'Cet étudiant possède déjà une réservation pour cette salle, cette date et ce créneau.',
  'This room has reached its maximum capacity for this time slot':
    'Cette salle a atteint sa capacité maximale pour ce créneau.',
  'Invalid groupCode':
    'Code d\'invitation invalide : utilisez entre 4 et 16 caractères alphanumériques.',
  'Room not found':
    'La salle sélectionnée est introuvable.',
  'Student not found':
    'L\'étudiant sélectionné est introuvable.',
  'Email must end with @edu.devinci.fr':
    'Veuillez saisir une adresse email universitaire se terminant par @edu.devinci.fr (ex. prenom.nom@edu.devinci.fr).',
  'name must contain between 1 and 120 characters':
    'Le nom complet doit contenir entre 1 et 120 caractères.',
  'email must contain between 1 and 120 characters':
    'L\'adresse email doit contenir entre 1 et 120 caractères.',
  'Invalid email':
    'Veuillez saisir une adresse email valide.'
}

export function formatApiErrorMessage (err, fallback = 'Une erreur est survenue.') {
  const rawMessage = err?.message || ''
  if (KNOWN_API_ERRORS[rawMessage]) {
    return KNOWN_API_ERRORS[rawMessage]
  }
  return rawMessage || fallback
}

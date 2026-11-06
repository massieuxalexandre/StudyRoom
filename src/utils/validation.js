import { rooms, students, timeSlots } from '../data.js'

export function httpError (status, message) {
  return Object.assign(new Error(message), { status })
}

export function positiveId (value) {
  if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1) {
    throw httpError(400, 'Expected a positive integer ID')
  }
  return Number(value)
}

export function findResource (items, value, label) {
  const id = positiveId(value)
  const item = items.find(item => item.id === id)
  if (!item) throw httpError(404, `${label} not found`)
  return item
}

function requiredText (value, field) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 120) {
    throw httpError(400, `${field} must contain between 1 and 120 characters`)
  }
  return value.trim()
}

export function roomInput (body) {
  const name = requiredText(body.name, 'name')
  const capacity = body.capacity
  if (!Number.isInteger(capacity) || capacity < 1 || capacity > 1000) {
    throw httpError(400, 'capacity must be an integer between 1 and 1000')
  }
  return { name, capacity }
}

export function studentInput (body) {
  const name = requiredText(body.name, 'name')
  const email = requiredText(body.email, 'email').toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw httpError(400, 'Invalid email')
  return { name, email }
}

export function validDate (value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, 'date must use YYYY-MM-DD')
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw httpError(400, 'Invalid date')
  }
  return value
}

export function reservationInput (body) {
  const roomId = positiveId(body.roomId)
  const studentId = positiveId(body.studentId)
  const date = validDate(body.date)
  const timeSlot = body.timeSlot
  if (!timeSlots.includes(timeSlot)) throw httpError(400, 'Invalid timeSlot')
  findResource(rooms, roomId, 'Room')
  findResource(students, studentId, 'Student')
  return { roomId, studentId, date, timeSlot }
}

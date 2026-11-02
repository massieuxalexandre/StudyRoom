import { httpError } from './http.js'

export function positiveId (value, field = 'id') {
  if (!['string', 'number'].includes(typeof value) || !/^\d+$/.test(String(value)) || !Number.isSafeInteger(Number(value)) || Number(value) < 1 || Number(value) > 4294967295) {
    throw httpError(400, `${field} must be a positive integer`)
  }
  return Number(value)
}

export function text (value, field, maxLength = 120) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw httpError(400, `${field} must be a non-empty string of at most ${maxLength} characters`)
  }
  return value.trim()
}

export function validDate (value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw httpError(400, 'date must use YYYY-MM-DD')
  }
  const date = new Date(`${value}T00:00:00Z`)
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || value < '1000-01-01') {
    throw httpError(400, 'Invalid date')
  }
  return value
}

export function roomInput (body) {
  const name = text(body.name, 'name')
  if (!Number.isInteger(body.capacity) || body.capacity < 1 || body.capacity > 65535) {
    throw httpError(400, 'capacity must be an integer between 1 and 65535')
  }
  if (!Number.isInteger(body.floor) || body.floor < -32768 || body.floor > 32767) {
    throw httpError(400, 'floor must be an integer between -32768 and 32767')
  }
  return { name, capacity: body.capacity, floor: body.floor, buildingId: positiveId(body.buildingId, 'buildingId') }
}

export function slotInput (body) {
  const date = validDate(body.date)
  const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/
  if (typeof body.startTime !== 'string' || typeof body.endTime !== 'string' || !timePattern.test(body.startTime) || !timePattern.test(body.endTime) || body.startTime >= body.endTime) {
    throw httpError(400, 'Use HH:mm times with startTime before endTime')
  }
  if (typeof body.available !== 'boolean') throw httpError(400, 'available must be a boolean')
  return {
    date,
    startTime: `${body.startTime}:00`,
    endTime: `${body.endTime}:00`,
    available: body.available,
    timeSlotId: body.timeSlotId === undefined ? null : positiveId(body.timeSlotId, 'timeSlotId')
  }
}

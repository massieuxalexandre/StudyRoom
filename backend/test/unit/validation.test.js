/**
 * Unit tests for src/utils/validation.js.
 * Pure functions and middleware tested in strict isolation without DB or HTTP.
 */
import { describe, it, expect, vi } from 'vitest'
import {
  timeSlots,
  isValidObjectId,
  isValidDate,
  validateDateQuery,
  validateRoomPayload,
  validateStudentPayload,
  validateDeVinciStudentPayload,
  validateReservationPayload,
  validateJoinReservationPayload,
  generateGroupCode,
  validateObjectIdParam
} from '../../src/utils/validation.js'

const VALID_ID_1 = '507f1f77bcf86cd799439011'
const VALID_ID_2 = '507F1F77BCF86CD799439012'

describe('timeSlots', () => {
  it('exposes the six allowed StudyRoom time slots', () => {
    expect(timeSlots).toEqual(['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'])
  })
})

describe('isValidObjectId', () => {
  it('accepts valid 24-character hex ObjectId strings', () => {
    expect(isValidObjectId(VALID_ID_1)).toBe(true)
    expect(isValidObjectId(VALID_ID_2)).toBe(true)
  })

  it('rejects short, long, non-hex, and non-string values', () => {
    expect(isValidObjectId('507f1f77bcf86cd79943901')).toBe(false)
    expect(isValidObjectId('507f1f77bcf86cd7994390111')).toBe(false)
    expect(isValidObjectId('507f1f77bcf86cd79943901z')).toBe(false)
    expect(isValidObjectId('')).toBe(false)
    expect(isValidObjectId(123456)).toBe(false)
    expect(isValidObjectId(null)).toBe(false)
    expect(isValidObjectId(undefined)).toBe(false)
  })
})

describe('isValidDate and validateDateQuery', () => {
  it('accepts valid calendar dates including leap-year Feb 29', () => {
    expect(isValidDate('2027-05-12')).toBe(true)
    expect(isValidDate('2024-02-29')).toBe(true)
    expect(validateDateQuery('2027-05-12')).toEqual({ valid: true, date: '2027-05-12' })
  })

  it('rejects non-strings and malformed date strings', () => {
    expect(isValidDate(null)).toBe(false)
    expect(isValidDate(20270512)).toBe(false)
    expect(isValidDate('2027/05/12')).toBe(false)
    expect(isValidDate('2027-5-2')).toBe(false)
    expect(validateDateQuery(undefined)).toEqual({
      valid: false,
      message: 'date must use YYYY-MM-DD'
    })
    expect(validateDateQuery('12-05-2027')).toEqual({
      valid: false,
      message: 'date must use YYYY-MM-DD'
    })
  })

  it('rejects impossible calendar dates such as non-leap Feb 29 and Feb 30', () => {
    expect(isValidDate('2027-02-29')).toBe(false)
    expect(isValidDate('2027-02-30')).toBe(false)
    expect(isValidDate('2027-04-31')).toBe(false)
    expect(isValidDate('2027-13-01')).toBe(false)
    expect(validateDateQuery('2027-02-29')).toEqual({
      valid: false,
      message: 'Invalid date'
    })
    expect(validateDateQuery('2027-02-30')).toEqual({
      valid: false,
      message: 'Invalid date'
    })
  })
})

describe('validateRoomPayload', () => {
  it('trims valid name and accepts boundary capacities 1 and 1000', () => {
    expect(validateRoomPayload({ name: '  Room A  ', capacity: 1 })).toEqual({
      valid: true,
      data: { name: 'Room A', capacity: 1 }
    })
    expect(validateRoomPayload({ name: 'Amphitheater', capacity: 1000 })).toEqual({
      valid: true,
      data: { name: 'Amphitheater', capacity: 1000 }
    })
  })

  it('rejects missing, empty, non-string, or over-120-char names', () => {
    expect(validateRoomPayload(null).valid).toBe(false)
    expect(validateRoomPayload({ capacity: 10 }).valid).toBe(false)
    expect(validateRoomPayload({ name: '   ', capacity: 10 }).valid).toBe(false)
    expect(validateRoomPayload({ name: 123, capacity: 10 }).valid).toBe(false)
    expect(validateRoomPayload({ name: 'a'.repeat(121), capacity: 10 })).toEqual({
      valid: false,
      message: 'name must contain between 1 and 120 characters'
    })
  })

  it('rejects non-integer, string, and out-of-range capacities', () => {
    for (const capacity of [0, -5, 1001, 4.5, '10', null, undefined]) {
      expect(validateRoomPayload({ name: 'Room B', capacity })).toEqual({
        valid: false,
        message: 'capacity must be an integer between 1 and 1000'
      })
    }
  })
})

describe('validateStudentPayload', () => {
  it('trims name and email and lowercases email', () => {
    expect(validateStudentPayload({
      name: '  Alice Martin  ',
      email: '  Alice.Martin@ESILV.fr  '
    })).toEqual({
      valid: true,
      data: { name: 'Alice Martin', email: 'alice.martin@esilv.fr' }
    })
  })

  it('rejects missing, empty, or over-120-char name or email', () => {
    expect(validateStudentPayload(undefined).valid).toBe(false)
    expect(validateStudentPayload({ name: '  ', email: 'a@b.fr' }).valid).toBe(false)
    expect(validateStudentPayload({ name: 'a'.repeat(121), email: 'a@b.fr' }).valid).toBe(false)
    expect(validateStudentPayload({ name: 'Alice', email: '' }).valid).toBe(false)
    expect(validateStudentPayload({ name: 'Alice', email: 42 }).valid).toBe(false)
    expect(validateStudentPayload({
      name: 'Alice',
      email: `${'a'.repeat(116)}@b.fr`
    })).toEqual({
      valid: false,
      message: 'email must contain between 1 and 120 characters'
    })
  })

  it('rejects invalid email formats', () => {
    for (const email of ['alice', 'alice@', '@esilv.fr', 'alice@esilv', 'alice @esilv.fr']) {
      expect(validateStudentPayload({ name: 'Alice', email })).toEqual({
        valid: false,
        message: 'Invalid email'
      })
    }
  })
})

describe('validateReservationPayload', () => {
  it('accepts valid 24-hex ObjectIds, calendar date, and allowed timeSlot', () => {
    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: VALID_ID_2,
      date: '2027-05-12',
      timeSlot: '14:00'
    })).toEqual({
      valid: true,
      data: {
        roomId: VALID_ID_1,
        studentId: VALID_ID_2,
        date: '2027-05-12',
        timeSlot: '14:00'
      }
    })
  })

  it('rejects invalid roomId or studentId', () => {
    expect(validateReservationPayload({
      roomId: 'bad-id',
      studentId: VALID_ID_2,
      date: '2027-05-12',
      timeSlot: '09:00'
    })).toEqual({ valid: false, message: 'Expected a valid ID' })

    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: '123',
      date: '2027-05-12',
      timeSlot: '09:00'
    })).toEqual({ valid: false, message: 'Expected a valid ID' })

    expect(validateReservationPayload(null)).toEqual({
      valid: false,
      message: 'Expected a valid ID'
    })
  })

  it('rejects invalid date or unsupported timeSlot', () => {
    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: VALID_ID_2,
      date: '2027-02-30',
      timeSlot: '09:00'
    })).toEqual({ valid: false, message: 'Invalid date' })

    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: VALID_ID_2,
      date: '2027-05-12',
      timeSlot: '12:00'
    })).toEqual({ valid: false, message: 'Invalid timeSlot' })
  })
})

describe('validateObjectIdParam middleware', () => {
  function makeRes () {
    return {
      statusCode: 0,
      body: null,
      status (code) { this.statusCode = code; return this },
      json (obj) { this.body = obj; return this }
    }
  }

  it('calls next() when the default id param is a valid ObjectId', () => {
    const middleware = validateObjectIdParam()
    const req = { params: { id: VALID_ID_1 } }
    const res = makeRes()
    const next = vi.fn()

    middleware(req, res, next)
    expect(next).toHaveBeenCalledTimes(1)
    expect(res.statusCode).toBe(0)
  })

  it('supports custom param names and returns 400 when invalid', () => {
    const middleware = validateObjectIdParam('roomId')
    const req = { params: { roomId: 'not-an-object-id' } }
    const res = makeRes()
    const next = vi.fn()

    middleware(req, res, next)
    expect(next).not.toHaveBeenCalled()
    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: true, message: 'Expected a valid ID' })
  })
})

describe('validateDeVinciStudentPayload', () => {
  it('accepts valid @edu.devinci.fr emails and normalizes case and whitespace', () => {
    expect(validateDeVinciStudentPayload({
      name: '  Camille Laurent  ',
      email: '  Camille.Laurent@EDU.DEVINCI.FR  '
    })).toEqual({
      valid: true,
      data: { name: 'Camille Laurent', email: 'camille.laurent@edu.devinci.fr' }
    })
  })

  it('rejects non-@edu.devinci.fr emails', () => {
    expect(validateDeVinciStudentPayload({
      name: 'Camille',
      email: 'camille@esilv.fr'
    })).toEqual({
      valid: false,
      message: 'Email must end with @edu.devinci.fr'
    })

    expect(validateDeVinciStudentPayload({
      name: 'Camille',
      email: 'camille@devinci.fr'
    })).toEqual({
      valid: false,
      message: 'Email must end with @edu.devinci.fr'
    })
  })
})

describe('generateGroupCode and group reservation validators', () => {
  it('generates alphanumeric uppercase codes of the requested length', () => {
    const code = generateGroupCode(6)
    expect(code).toMatch(/^[A-Z0-9]{6}$/)
  })

  it('parses optional isGroup and groupCode in validateReservationPayload', () => {
    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: VALID_ID_2,
      date: '2027-05-12',
      timeSlot: '14:00',
      isGroup: true
    })).toEqual({
      valid: true,
      data: {
        roomId: VALID_ID_1,
        studentId: VALID_ID_2,
        date: '2027-05-12',
        timeSlot: '14:00',
        isGroup: true
      }
    })

    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: VALID_ID_2,
      date: '2027-05-12',
      timeSlot: '14:00',
      isGroup: 'yes'
    })).toEqual({ valid: false, message: 'isGroup must be a boolean' })

    expect(validateReservationPayload({
      roomId: VALID_ID_1,
      studentId: VALID_ID_2,
      date: '2027-05-12',
      timeSlot: '14:00',
      groupCode: ' ab! '
    })).toEqual({ valid: false, message: 'Invalid groupCode' })
  })

  it('validates join payloads with studentId and uppercase groupCode', () => {
    expect(validateJoinReservationPayload({
      studentId: VALID_ID_1,
      groupCode: ' k7m4p2 '
    })).toEqual({
      valid: true,
      data: { studentId: VALID_ID_1, groupCode: 'K7M4P2' }
    })

    expect(validateJoinReservationPayload({
      studentId: 'bad',
      groupCode: 'K7M4P2'
    })).toEqual({ valid: false, message: 'Expected a valid ID' })

    expect(validateJoinReservationPayload({
      studentId: VALID_ID_1,
      groupCode: 'a!'
    })).toEqual({ valid: false, message: 'Invalid groupCode' })
  })
})

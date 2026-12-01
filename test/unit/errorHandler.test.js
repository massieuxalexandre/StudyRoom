/**
 * Unit tests for src/utils/errorHandler.js.
 * We stub a minimal `res` object to capture status and body.
 */
import { describe, it, expect } from 'vitest'
import { errorHandler } from '../../src/utils/errorHandler.js'

function makeRes () {
  return {
    statusCode: 0,
    body: null,
    status (code) { this.statusCode = code; return this },
    json (obj) { this.body = obj; return this }
  }
}

describe('errorHandler', () => {
  it('defaults to 500 with generic message', () => {
    const res = makeRes()
    errorHandler({}, {}, res, () => {})
    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: true, message: 'Internal Server Error' })
  })

  it('uses provided status and message', () => {
    const res = makeRes()
    errorHandler({ status: 418, message: 'teapot' }, {}, res, () => {})
    expect(res.statusCode).toBe(418)
    expect(res.body).toEqual({ error: true, message: 'teapot' })
  })

  it('hides internal exception details in 500 responses', () => {
    const res = makeRes()
    errorHandler(new Error('Private implementation details'), {}, res, () => {})
    expect(res.statusCode).toBe(500)
    expect(res.body).toEqual({ error: true, message: 'Internal Server Error' })
  })

  it('falls back to Internal Server Error when 4xx error has no message', () => {
    const res = makeRes()
    errorHandler({ status: 400 }, {}, res, () => {})
    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: true, message: 'Internal Server Error' })
  })

  it('maps MongoDB duplicate key error (code 11000) to 409', () => {
    const res = makeRes()
    errorHandler({ code: 11000 }, {}, res, () => {})
    expect(res.statusCode).toBe(409)
    expect(res.body).toEqual({
      error: true,
      message: 'This room is already reserved for this date and time slot'
    })
  })

  it('maps Mongoose CastError to 400', () => {
    const res = makeRes()
    errorHandler({ name: 'CastError', path: '_id', value: 'bad' }, {}, res, () => {})
    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({ error: true, message: 'Expected a valid ID' })
  })

  it('maps Mongoose ValidationError to 400 using first field error message', () => {
    const res = makeRes()
    errorHandler({
      name: 'ValidationError',
      errors: {
        name: { message: 'name must contain between 1 and 120 characters' }
      }
    }, {}, res, () => {})
    expect(res.statusCode).toBe(400)
    expect(res.body).toEqual({
      error: true,
      message: 'name must contain between 1 and 120 characters'
    })
  })

  it('maps Mongoose ValidationError without errors map to err.message or Validation failed', () => {
    const resWithMessage = makeRes()
    errorHandler({ name: 'ValidationError', message: 'Custom validation message' }, {}, resWithMessage, () => {})
    expect(resWithMessage.statusCode).toBe(400)
    expect(resWithMessage.body).toEqual({ error: true, message: 'Custom validation message' })

    const resFallback = makeRes()
    errorHandler({ name: 'ValidationError' }, {}, resFallback, () => {})
    expect(resFallback.statusCode).toBe(400)
    expect(resFallback.body).toEqual({ error: true, message: 'Validation failed' })
  })
})

/**
 * Centralized Express error handler.
 * Ensures consistent JSON error shape across the API.
 */
export function errorHandler (err, _req, res, _next) {
  if (err?.code === 11000) {
    return res.status(409).json({
      error: true,
      message: 'This room is already reserved for this date and time slot'
    })
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: true, message: 'Expected a valid ID' })
  }

  if (err?.name === 'ValidationError') {
    const firstError = err.errors ? Object.values(err.errors)[0]?.message : null
    return res.status(400).json({
      error: true,
      message: firstError || err.message || 'Validation failed'
    })
  }

  const status = err?.status ?? 500
  const message = status >= 500 ? 'Internal Server Error' : (err?.message ?? 'Internal Server Error')
  res.status(status).json({ error: true, message })
}

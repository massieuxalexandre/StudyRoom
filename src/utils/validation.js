// Règles partagées par les routes du Lab 6.
export const timeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']

export function isPositiveId (value) {
  return ['string', 'number'].includes(typeof value) &&
    /^\d+$/.test(String(value)) && Number.isSafeInteger(Number(value)) && Number(value) > 0
}

export function isValidDate (value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// router.param('id', validateId) vérifie l'identifiant avant GET, PUT ou DELETE.
export function validateId (req, res, next) {
  if (!isPositiveId(req.params.id)) {
    return res.status(400).json({ error: true, message: 'Expected a positive integer ID' })
  }
  next()
}

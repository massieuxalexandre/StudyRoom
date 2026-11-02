export function httpError (status, message) {
  return Object.assign(new Error(message), { status })
}

export const asyncRoute = handler => (req, res, next) => {
  Promise.resolve().then(() => handler(req, res, next)).catch(next)
}

export function requireFound (value, message) {
  if (!value) throw httpError(404, message)
  return value
}

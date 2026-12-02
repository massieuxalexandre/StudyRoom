export const TIME_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']

export function sortRoomsByName (rooms) {
  if (!Array.isArray(rooms)) return []
  return [...rooms].sort((a, b) => a.name.localeCompare(b.name, 'fr', { numeric: true }))
}

export function getTodayDateString () {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export class ApiError extends Error {
  constructor (message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest (path, options = {}) {
  const { body, headers, ...rest } = options
  const requestHeaders = { ...headers }
  let requestBody = body

  if (body !== undefined && typeof body !== 'string') {
    requestBody = JSON.stringify(body)
    if (!requestHeaders['Content-Type']) {
      requestHeaders['Content-Type'] = 'application/json'
    }
  }

  const response = await fetch(path, {
    ...rest,
    headers: requestHeaders,
    body: requestBody
  })

  if (response.status === 204) {
    return null
  }

  const contentType = response.headers.get('content-type') || ''
  let payload = null

  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => null)
  } else {
    const text = await response.text().catch(() => '')
    payload = text ? { message: text } : null
  }

  if (!response.ok) {
    const message = payload?.message || `Erreur HTTP ${response.status}`
    throw new ApiError(message, response.status)
  }

  return payload
}

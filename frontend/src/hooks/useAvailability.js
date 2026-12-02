import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../utils/apiClient.js'

export function useAvailability (roomId, date) {
  const [reloadTick, setReloadTick] = useState(0)
  const [state, setState] = useState({
    loadedKey: null,
    slots: [],
    error: null
  })

  const requestKey = roomId && date ? `${roomId}::${date}::${reloadTick}` : null

  useEffect(() => {
    if (!roomId || !date || !requestKey) {
      return undefined
    }

    const controller = new AbortController()
    const encodedDate = encodeURIComponent(date)

    apiRequest(`/api/rooms/${roomId}/availability?date=${encodedDate}`, {
      signal: controller.signal
    })
      .then((data) => {
        setState({
          loadedKey: requestKey,
          slots: Array.isArray(data) ? data : [],
          error: null
        })
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setState({
          loadedKey: requestKey,
          slots: [],
          error: err.message || 'Erreur lors du chargement des disponibilités'
        })
      })

    return () => controller.abort()
  }, [roomId, date, requestKey])

  const reload = useCallback(() => {
    setReloadTick((tick) => tick + 1)
  }, [])

  const loading = Boolean(requestKey) && state.loadedKey !== requestKey

  return {
    slots: !requestKey || loading ? [] : state.slots,
    loading,
    error: !requestKey || loading ? null : state.error,
    reload
  }
}

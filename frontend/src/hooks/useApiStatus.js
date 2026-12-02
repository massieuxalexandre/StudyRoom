import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../utils/apiClient.js'

export function useApiStatus () {
  const [reloadTick, setReloadTick] = useState(0)
  const [state, setState] = useState({
    loadedTick: -1,
    online: false,
    message: 'Vérification de la connexion API...'
  })

  useEffect(() => {
    const controller = new AbortController()

    apiRequest('/api', { signal: controller.signal })
      .then((data) => {
        setState({
          loadedTick: reloadTick,
          online: Boolean(data?.ok),
          message: data?.message || 'StudyRoom API connectée'
        })
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setState({
          loadedTick: reloadTick,
          online: false,
          message: err.message || 'Backend indisponible'
        })
      })

    return () => controller.abort()
  }, [reloadTick])

  const reload = useCallback(() => {
    setReloadTick((tick) => tick + 1)
  }, [])

  return {
    online: state.online,
    loading: state.loadedTick !== reloadTick,
    message: state.message,
    reload
  }
}

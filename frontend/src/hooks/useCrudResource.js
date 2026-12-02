import { useCallback, useEffect, useState } from 'react'
import { apiRequest } from '../utils/apiClient.js'

export function useCrudResource (basePath, { enabled = true } = {}) {
  const [reloadTick, setReloadTick] = useState(0)
  const [mutating, setMutating] = useState(false)
  const [state, setState] = useState({
    loadedTick: -1,
    items: [],
    error: null
  })

  useEffect(() => {
    if (!enabled) return undefined

    const controller = new AbortController()

    apiRequest(basePath, { signal: controller.signal })
      .then((data) => {
        setState({
          loadedTick: reloadTick,
          items: Array.isArray(data) ? data : [],
          error: null
        })
      })
      .catch((err) => {
        if (err.name === 'AbortError') return
        setState((prev) => ({
          ...prev,
          loadedTick: reloadTick,
          error: err.message || 'Erreur lors du chargement des données'
        }))
      })

    return () => controller.abort()
  }, [basePath, enabled, reloadTick])

  const reload = useCallback(() => {
    setReloadTick((tick) => tick + 1)
  }, [])

  const createItem = useCallback(async (payload) => {
    setMutating(true)
    setState((prev) => ({ ...prev, error: null }))
    try {
      const created = await apiRequest(basePath, {
        method: 'POST',
        body: payload
      })
      setState((prev) => ({
        ...prev,
        items: [...prev.items, created]
      }))
      return created
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err.message || 'Erreur lors de la création'
      }))
      throw err
    } finally {
      setMutating(false)
    }
  }, [basePath])

  const postAndAppend = useCallback(async (subPath, payload) => {
    setMutating(true)
    setState((prev) => ({ ...prev, error: null }))
    try {
      const created = await apiRequest(`${basePath}${subPath}`, {
        method: 'POST',
        body: payload
      })
      setState((prev) => ({
        ...prev,
        items: [...prev.items, created]
      }))
      return created
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err.message || 'Erreur lors de la création'
      }))
      throw err
    } finally {
      setMutating(false)
    }
  }, [basePath])

  const updateItem = useCallback(async (id, payload) => {
    setMutating(true)
    setState((prev) => ({ ...prev, error: null }))
    try {
      const updated = await apiRequest(`${basePath}/${id}`, {
        method: 'PUT',
        body: payload
      })
      setState((prev) => ({
        ...prev,
        items: prev.items.map((item) => (item._id === id ? updated : item))
      }))
      return updated
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err.message || 'Erreur lors de la modification'
      }))
      throw err
    } finally {
      setMutating(false)
    }
  }, [basePath])

  const deleteItem = useCallback(async (id) => {
    setMutating(true)
    setState((prev) => ({ ...prev, error: null }))
    try {
      await apiRequest(`${basePath}/${id}`, {
        method: 'DELETE'
      })
      setState((prev) => ({
        ...prev,
        items: prev.items.filter((item) => item._id !== id)
      }))
      return true
    } catch (err) {
      setState((prev) => ({
        ...prev,
        error: err.message || 'Erreur lors de la suppression'
      }))
      throw err
    } finally {
      setMutating(false)
    }
  }, [basePath])

  const clearError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }))
  }, [])

  return {
    items: state.items,
    loading: enabled && state.loadedTick !== reloadTick,
    mutating,
    error: state.error,
    reload,
    createItem,
    postAndAppend,
    updateItem,
    deleteItem,
    clearError
  }
}

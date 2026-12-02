import { useCallback } from 'react'
import { useCrudResource } from './useCrudResource.js'

export function useReservations () {
  const {
    items: reservations,
    loading,
    mutating,
    error,
    reload,
    createItem: createReservation,
    postAndAppend,
    updateItem: updateReservation,
    deleteItem: deleteReservation,
    clearError
  } = useCrudResource('/api/reservations')

  const joinReservation = useCallback(
    ({ studentId, groupCode }) => postAndAppend('/join', {
      studentId,
      groupCode: String(groupCode ?? '').trim().toUpperCase()
    }),
    [postAndAppend]
  )

  return {
    reservations,
    loading,
    mutating,
    error,
    reload,
    createReservation,
    joinReservation,
    updateReservation,
    deleteReservation,
    clearError
  }
}

import { useCrudResource } from './useCrudResource.js'

export function useReservations () {
  const {
    items: reservations,
    loading,
    mutating,
    error,
    reload,
    createItem: createReservation,
    updateItem: updateReservation,
    deleteItem: deleteReservation,
    clearError
  } = useCrudResource('/api/reservations')

  return {
    reservations,
    loading,
    mutating,
    error,
    reload,
    createReservation,
    updateReservation,
    deleteReservation,
    clearError
  }
}

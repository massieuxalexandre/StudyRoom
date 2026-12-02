import { useCrudResource } from './useCrudResource.js'

export function useRooms () {
  const {
    items: rooms,
    loading,
    mutating,
    error,
    reload,
    createItem: createRoom,
    updateItem: updateRoom,
    deleteItem: deleteRoom,
    clearError
  } = useCrudResource('/api/rooms')

  return {
    rooms,
    loading,
    mutating,
    error,
    reload,
    createRoom,
    updateRoom,
    deleteRoom,
    clearError
  }
}

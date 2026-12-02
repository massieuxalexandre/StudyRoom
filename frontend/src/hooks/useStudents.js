import { useCrudResource } from './useCrudResource.js'

export function useStudents (options = {}) {
  const {
    items: students,
    loading,
    mutating,
    error,
    reload,
    createItem: createStudent,
    updateItem: updateStudent,
    deleteItem: deleteStudent,
    clearError
  } = useCrudResource('/api/students', options)

  return {
    students,
    loading,
    mutating,
    error,
    reload,
    createStudent,
    updateStudent,
    deleteStudent,
    clearError
  }
}

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import PropTypes from 'prop-types'
import { apiRequest } from '../utils/apiClient.js'

const STORAGE_MODE_KEY = 'studyroom_role_mode'
const STORAGE_STUDENT_KEY = 'studyroom_current_student'

const RoleContext = createContext(null)

function readStoredMode () {
  try {
    const stored = window.localStorage.getItem(STORAGE_MODE_KEY)
    return stored === 'admin' ? 'admin' : 'student'
  } catch {
    return 'student'
  }
}

function readStoredStudent () {
  try {
    const raw = window.localStorage.getItem(STORAGE_STUDENT_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (
      parsed &&
      typeof parsed._id === 'string' &&
      typeof parsed.name === 'string' &&
      typeof parsed.email === 'string'
    ) {
      return {
        _id: parsed._id,
        name: parsed.name,
        email: parsed.email
      }
    }
    return null
  } catch {
    return null
  }
}

function writeStoredStudent (student) {
  try {
    if (student) {
      window.localStorage.setItem(STORAGE_STUDENT_KEY, JSON.stringify(student))
    } else {
      window.localStorage.removeItem(STORAGE_STUDENT_KEY)
    }
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function RoleProvider ({ children }) {
  const [mode, setModeState] = useState(readStoredMode)
  const [currentStudent, setCurrentStudent] = useState(readStoredStudent)

  useEffect(() => {
    const stored = readStoredStudent()
    if (!stored?._id) return undefined

    const controller = new AbortController()

    apiRequest(`/api/students/${stored._id}`, { signal: controller.signal })
      .then((fresh) => {
        if (fresh && typeof fresh._id === 'string') {
          const normalized = {
            _id: fresh._id,
            name: fresh.name,
            email: fresh.email
          }
          setCurrentStudent(normalized)
          writeStoredStudent(normalized)
        }
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return
        if (err?.status === 404 || err?.status === 400) {
          setCurrentStudent(null)
          writeStoredStudent(null)
        }
      })

    return () => controller.abort()
  }, [])

  const setMode = useCallback((nextMode) => {
    const normalized = nextMode === 'admin' ? 'admin' : 'student'
    setModeState(normalized)
    try {
      window.localStorage.setItem(STORAGE_MODE_KEY, normalized)
    } catch {
      // Ignore storage errors
    }
  }, [])

  const registerStudent = useCallback(async ({ name, email }) => {
    const createdOrExisting = await apiRequest('/api/students/register', {
      method: 'POST',
      body: { name, email }
    })

    const normalized = {
      _id: createdOrExisting._id,
      name: createdOrExisting.name,
      email: createdOrExisting.email
    }

    setCurrentStudent(normalized)
    writeStoredStudent(normalized)
    return normalized
  }, [])

  const logoutStudent = useCallback(() => {
    setCurrentStudent(null)
    writeStoredStudent(null)
  }, [])

  const value = useMemo(() => ({
    mode,
    setMode,
    currentStudent,
    registerStudent,
    logoutStudent
  }), [mode, setMode, currentStudent, registerStudent, logoutStudent])

  return (
    <RoleContext.Provider value={value}>
      {children}
    </RoleContext.Provider>
  )
}

RoleProvider.propTypes = {
  children: PropTypes.node.isRequired
}

// oxlint-disable-next-line react/only-export-components
export function useRole () {
  const context = useContext(RoleContext)
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider')
  }
  return context
}

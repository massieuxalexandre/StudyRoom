import { useCallback, useRef, useState } from 'react'

export function useValidatedForm ({
  initialValues,
  fieldOrder,
  validateField,
  validateAll,
  onSubmit,
  onValuesChange = null
}) {
  const [values, setValues] = useState(initialValues)
  const [errors, setErrors] = useState({})
  const [dirty, setDirty] = useState({})
  const fieldRefs = useRef({})

  const registerRef = useCallback((field) => (node) => {
    fieldRefs.current[field] = node
  }, [])

  const handleChange = useCallback((event) => {
    const { name, type, value, checked } = event.target
    const nextValue = type === 'checkbox' ? checked : value
    setValues((prev) => ({ ...prev, [name]: nextValue }))
    setDirty((prev) => (prev[name] ? prev : { ...prev, [name]: true }))
    setErrors((prev) => {
      if (!prev[name]) return prev
      const next = { ...prev }
      delete next[name]
      return next
    })
    if (onValuesChange) {
      onValuesChange(name, nextValue)
    }
  }, [onValuesChange])

  const handleBlur = useCallback((event) => {
    const { name, type, value, checked } = event.target
    if (!dirty[name]) return
    const currentValue = type === 'checkbox' ? checked : value
    const message = validateField(name, currentValue)
    setErrors((prev) => {
      if (!message) {
        if (!prev[name]) return prev
        const next = { ...prev }
        delete next[name]
        return next
      }
      if (prev[name] === message) return prev
      return { ...prev, [name]: message }
    })
  }, [dirty, validateField])

  const handleSubmit = useCallback((event) => {
    event.preventDefault()
    const nextErrors = validateAll(values)
    setErrors(nextErrors)

    const firstInvalidField = fieldOrder.find((field) => Boolean(nextErrors[field]))
    if (firstInvalidField) {
      fieldRefs.current[firstInvalidField]?.focus()
      return
    }

    onSubmit(values)
  }, [fieldOrder, onSubmit, validateAll, values])

  return {
    values,
    errors,
    registerRef,
    handleChange,
    handleBlur,
    handleSubmit
  }
}

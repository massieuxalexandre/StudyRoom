import { useCallback, useId, useState } from 'react'
import PropTypes from 'prop-types'
import { useValidatedForm } from '../hooks/useValidatedForm.js'
import {
  formatApiErrorMessage,
  validateDeVinciStudentField,
  validateDeVinciStudentForm
} from '../utils/formValidation.js'

const FIELD_ORDER = ['name', 'email']
const INITIAL_VALUES = { name: '', email: '' }

function StudentAccessPanel ({ onRegister, onSwitchToAdmin }) {
  const formId = useId()
  const headingId = `${formId}-title`
  const nameInputId = `${formId}-name`
  const emailInputId = `${formId}-email`

  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')

  const clearSubmitError = useCallback(() => {
    setSubmitError('')
  }, [])

  const handleValidSubmit = useCallback(async (values) => {
    setSubmitting(true)
    setSubmitError('')
    try {
      await onRegister({
        name: values.name.trim(),
        email: values.email.trim().toLowerCase()
      })
    } catch (err) {
      setSubmitError(formatApiErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }, [onRegister])

  const {
    values,
    errors,
    registerRef,
    handleChange,
    handleBlur,
    handleSubmit
  } = useValidatedForm({
    initialValues: INITIAL_VALUES,
    fieldOrder: FIELD_ORDER,
    validateField: validateDeVinciStudentField,
    validateAll: validateDeVinciStudentForm,
    onSubmit: handleValidSubmit,
    onValuesChange: clearSubmitError
  })

  return (
    <div className="access-panel-wrap">
      <section className="surface-panel access-panel" aria-labelledby={headingId}>
        <div className="panel-header access-panel-header">
          <div>
            <h1 id={headingId} className="access-panel-title">
              Student Portal: Passwordless Sign-In
            </h1>
            <p className="access-panel-subtitle">
              Sign in with your full name and De Vinci university email to browse study rooms and manage your reservations.
            </p>
          </div>
        </div>

        <form
          className="panel-body crud-form"
          noValidate
          onSubmit={handleSubmit}
          aria-labelledby={headingId}
        >
          {submitError ? (
            <div className="alert-banner" role="alert">
              <p className="alert-banner-text">{submitError}</p>
            </div>
          ) : null}

          <div className="form-field">
            <label htmlFor={nameInputId} className="form-label">
              Full name <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('name')}
              id={nameInputId}
              name="name"
              type="text"
              autoComplete="name"
              enterKeyHint="next"
              className={errors.name ? 'form-control form-control--invalid' : 'form-control'}
              placeholder="e.g. Camille Laurent"
              maxLength={120}
              required
              value={values.name}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? `${nameInputId}-error ${nameInputId}-help` : `${nameInputId}-help`}
            />
            <span id={`${nameInputId}-help`} className="form-hint">
              Between 1 and 120 characters.
            </span>
            {errors.name ? (
              <p id={`${nameInputId}-error`} className="form-error" role="alert">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label htmlFor={emailInputId} className="form-label">
              University email <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('email')}
              id={emailInputId}
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              className={errors.email ? 'form-control form-control--invalid' : 'form-control'}
              placeholder="e.g. firstname.lastname@edu.devinci.fr"
              maxLength={120}
              required
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? `${emailInputId}-error ${emailInputId}-help` : `${emailInputId}-help`}
            />
            <span id={`${emailInputId}-help`} className="form-hint">
              Must end with @edu.devinci.fr (e.g. firstname.lastname@edu.devinci.fr).
            </span>
            {errors.email ? (
              <p id={`${emailInputId}-error`} className="form-error" role="alert">
                {errors.email}
              </p>
            ) : null}
          </div>

          <div className="access-panel-actions">
            <button
              type="submit"
              className="btn btn-primary access-submit-btn"
              disabled={submitting}
            >
              {submitting ? 'Signing in...' : 'Enter my space'}
            </button>
          </div>

          <p className="access-panel-note">
            Managing rooms or the directory? You can switch to Admin mode from the top-right toggle{' '}
            <button
              type="button"
              className="text-link-button"
              onClick={onSwitchToAdmin}
            >
              (switch to Admin mode)
            </button>
            .
          </p>
        </form>
      </section>
    </div>
  )
}

StudentAccessPanel.propTypes = {
  onRegister: PropTypes.func.isRequired,
  onSwitchToAdmin: PropTypes.func.isRequired
}

export default StudentAccessPanel

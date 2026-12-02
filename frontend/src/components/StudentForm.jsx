import { useCallback, useId } from 'react'
import PropTypes from 'prop-types'
import { useValidatedForm } from '../hooks/useValidatedForm.js'
import { validateStudentField, validateStudentForm } from '../utils/formValidation.js'

const FIELD_ORDER = ['name', 'email']

function StudentForm ({
  initialData = null,
  defaultValues = null,
  submitting = false,
  submitError = null,
  onClearError = null,
  onSubmit,
  onCancel
}) {
  const formId = useId()
  const headingId = `${formId}-title`
  const nameId = `${formId}-name`
  const emailId = `${formId}-email`

  const isEditing = Boolean(initialData)

  const initialValues = {
    name: initialData?.name ?? defaultValues?.name ?? '',
    email: initialData?.email ?? defaultValues?.email ?? ''
  }

  const handleValidSubmit = useCallback((values) => {
    onSubmit({
      name: values.name.trim(),
      email: values.email.trim().toLowerCase()
    })
  }, [onSubmit])

  const {
    values,
    errors,
    registerRef,
    handleChange,
    handleBlur,
    handleSubmit
  } = useValidatedForm({
    initialValues,
    fieldOrder: FIELD_ORDER,
    validateField: validateStudentField,
    validateAll: validateStudentForm,
    onSubmit: handleValidSubmit,
    onValuesChange: onClearError
  })

  return (
    <section className="surface-panel form-panel" aria-labelledby={headingId}>
      <div className="panel-header">
        <h2 id={headingId} className="panel-title">
          {isEditing ? `Modifier l'étudiant : ${initialData.name}` : 'Nouvel étudiant'}
        </h2>
      </div>

      <form className="panel-body crud-form" noValidate onSubmit={handleSubmit} aria-labelledby={headingId}>
        {submitError ? (
          <div className="alert-banner" role="alert">
            <p className="alert-banner-text">{submitError}</p>
          </div>
        ) : null}

        <div className="form-grid">
          <div className="form-field">
            <label htmlFor={nameId} className="form-label">
              Nom complet <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('name')}
              id={nameId}
              name="name"
              type="text"
              autoComplete="name"
              className={errors.name ? 'form-control form-control--invalid' : 'form-control'}
              placeholder="Ex. Camille Laurent"
              maxLength={120}
              required
              value={values.name}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? `${nameId}-error ${nameId}-help` : `${nameId}-help`}
            />
            <span id={`${nameId}-help`} className="form-hint">
              Entre 1 et 120 caractères.
            </span>
            {errors.name ? (
              <p id={`${nameId}-error`} className="form-error" role="alert">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label htmlFor={emailId} className="form-label">
              Adresse email <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('email')}
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              className={errors.email ? 'form-control form-control--invalid' : 'form-control'}
              placeholder="Ex. camille.laurent@edu.devinci.fr"
              maxLength={120}
              required
              value={values.email}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? `${emailId}-error ${emailId}-help` : `${emailId}-help`}
            />
            <span id={`${emailId}-help`} className="form-hint">
              Format email valide, normalisé en minuscules (max. 120 caractères).
            </span>
            {errors.email ? (
              <p id={`${emailId}-error`} className="form-error" role="alert">
                {errors.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="form-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={submitting}
          >
            Annuler
          </button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? 'Enregistrement...'
              : isEditing
                ? 'Enregistrer les modifications'
                : 'Ajouter l\'étudiant'}
          </button>
        </div>
      </form>
    </section>
  )
}

StudentForm.propTypes = {
  initialData: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    email: PropTypes.string.isRequired
  }),
  defaultValues: PropTypes.shape({
    name: PropTypes.string,
    email: PropTypes.string
  }),
  submitting: PropTypes.bool,
  submitError: PropTypes.string,
  onClearError: PropTypes.func,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired
}

export default StudentForm

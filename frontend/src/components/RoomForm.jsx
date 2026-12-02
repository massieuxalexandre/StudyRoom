import { useCallback, useId } from 'react'
import PropTypes from 'prop-types'
import { useValidatedForm } from '../hooks/useValidatedForm.js'
import { validateRoomField, validateRoomForm } from '../utils/formValidation.js'

const FIELD_ORDER = ['name', 'capacity']

function RoomForm ({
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
  const capacityId = `${formId}-capacity`

  const isEditing = Boolean(initialData)

  const initialValues = {
    name: initialData?.name ?? defaultValues?.name ?? '',
    capacity: initialData?.capacity !== undefined
      ? String(initialData.capacity)
      : defaultValues?.capacity !== undefined
        ? String(defaultValues.capacity)
        : ''
  }

  const handleValidSubmit = useCallback((values) => {
    onSubmit({
      name: values.name.trim(),
      capacity: Number.parseInt(String(values.capacity).trim(), 10)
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
    validateField: validateRoomField,
    validateAll: validateRoomForm,
    onSubmit: handleValidSubmit,
    onValuesChange: onClearError
  })

  return (
    <section className="surface-panel form-panel" aria-labelledby={headingId}>
      <div className="panel-header">
        <h2 id={headingId} className="panel-title">
          {isEditing ? `Modifier la salle : ${initialData.name}` : 'Nouvelle salle d\'étude'}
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
              Nom de la salle <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('name')}
              id={nameId}
              name="name"
              type="text"
              autoComplete="off"
              className={errors.name ? 'form-control form-control--invalid' : 'form-control'}
              placeholder="Ex. Salle B204"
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
            <label htmlFor={capacityId} className="form-label">
              Capacité (places) <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('capacity')}
              id={capacityId}
              name="capacity"
              type="number"
              autoComplete="off"
              inputMode="numeric"
              min={1}
              max={1000}
              step={1}
              className={errors.capacity ? 'form-control form-control--invalid' : 'form-control'}
              placeholder="Ex. 12"
              required
              value={values.capacity}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.capacity ? 'true' : undefined}
              aria-describedby={errors.capacity ? `${capacityId}-error ${capacityId}-help` : `${capacityId}-help`}
            />
            <span id={`${capacityId}-help`} className="form-hint">
              Nombre entier de 1 à 1000.
            </span>
            {errors.capacity ? (
              <p id={`${capacityId}-error`} className="form-error" role="alert">
                {errors.capacity}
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
                : 'Créer la salle'}
          </button>
        </div>
      </form>
    </section>
  )
}

RoomForm.propTypes = {
  initialData: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    capacity: PropTypes.number.isRequired
  }),
  defaultValues: PropTypes.shape({
    name: PropTypes.string,
    capacity: PropTypes.oneOfType([PropTypes.string, PropTypes.number])
  }),
  submitting: PropTypes.bool,
  submitError: PropTypes.string,
  onClearError: PropTypes.func,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired
}

export default RoomForm

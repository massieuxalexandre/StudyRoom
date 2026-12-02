import { useCallback, useId } from 'react'
import PropTypes from 'prop-types'
import { useValidatedForm } from '../hooks/useValidatedForm.js'
import { normalizeGroupCode, validateJoinField, validateJoinForm } from '../utils/formValidation.js'

const FIELD_ORDER = ['groupCode', 'studentId']

function JoinReservationForm ({
  students,
  lockedStudent = null,
  submitting = false,
  submitError = null,
  onClearError = null,
  onSubmit,
  onCancel
}) {
  const formId = useId()
  const headingId = `${formId}-title`
  const codeInputId = `${formId}-code`
  const studentIdInputId = `${formId}-student`

  const initialValues = {
    groupCode: '',
    studentId: lockedStudent?._id ?? ''
  }

  const handleValidSubmit = useCallback((values) => {
    onSubmit({
      studentId: lockedStudent ? lockedStudent._id : values.studentId,
      groupCode: normalizeGroupCode(values.groupCode)
    })
  }, [lockedStudent, onSubmit])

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
    validateField: validateJoinField,
    validateAll: validateJoinForm,
    onSubmit: handleValidSubmit,
    onValuesChange: onClearError
  })

  return (
    <section className="surface-panel form-panel" aria-labelledby={headingId}>
      <div className="panel-header">
        <h2 id={headingId} className="panel-title">
          Rejoindre une réservation de groupe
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
            <label htmlFor={codeInputId} className="form-label">
              Code d'invitation <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('groupCode')}
              id={codeInputId}
              name="groupCode"
              type="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={16}
              className={
                errors.groupCode
                  ? 'form-control form-control--code form-control--invalid'
                  : 'form-control form-control--code'
              }
              placeholder="Ex. K7M4P2"
              required
              value={values.groupCode}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.groupCode ? 'true' : undefined}
              aria-describedby={errors.groupCode ? `${codeInputId}-error ${codeInputId}-help` : `${codeInputId}-help`}
            />
            <span id={`${codeInputId}-help`} className="form-hint">
              Code de 4 à 16 caractères alphanumériques partagé par l'organisateur.
            </span>
            {errors.groupCode ? (
              <p id={`${codeInputId}-error`} className="form-error" role="alert">
                {errors.groupCode}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label htmlFor={studentIdInputId} className="form-label">
              Étudiant <span className="required-mark" aria-hidden="true">*</span>
            </label>
            {lockedStudent ? (
              <>
                <input
                  id={studentIdInputId}
                  name="studentIdDisplay"
                  type="text"
                  className="form-control form-control--readonly"
                  value={`${lockedStudent.name} (${lockedStudent.email})`}
                  readOnly
                  aria-describedby={`${studentIdInputId}-help`}
                />
                <span id={`${studentIdInputId}-help`} className="form-hint">
                  Inscription enregistrée pour votre compte étudiant.
                </span>
              </>
            ) : (
              <>
                <select
                  ref={registerRef('studentId')}
                  id={studentIdInputId}
                  name="studentId"
                  autoComplete="off"
                  className={errors.studentId ? 'form-control form-control--invalid' : 'form-control'}
                  required
                  value={values.studentId}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  aria-invalid={errors.studentId ? 'true' : undefined}
                  aria-describedby={errors.studentId ? `${studentIdInputId}-error ${studentIdInputId}-help` : `${studentIdInputId}-help`}
                >
                  <option value="">Sélectionner un étudiant...</option>
                  {students.map((student) => (
                    <option key={student._id} value={student._id}>
                      {student.name} ({student.email})
                    </option>
                  ))}
                </select>
                <span id={`${studentIdInputId}-help`} className="form-hint">
                  Étudiant qui rejoint la séance de groupe.
                </span>
                {errors.studentId ? (
                  <p id={`${studentIdInputId}-error`} className="form-error" role="alert">
                    {errors.studentId}
                  </p>
                ) : null}
              </>
            )}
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
            {submitting ? 'Connexion...' : 'Rejoindre la réservation'}
          </button>
        </div>
      </form>
    </section>
  )
}

JoinReservationForm.propTypes = {
  students: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      email: PropTypes.string.isRequired
    })
  ).isRequired,
  lockedStudent: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    name: PropTypes.string.isRequired,
    email: PropTypes.string.isRequired
  }),
  submitting: PropTypes.bool,
  submitError: PropTypes.string,
  onClearError: PropTypes.func,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired
}

export default JoinReservationForm

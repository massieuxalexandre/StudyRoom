import { useCallback, useId, useMemo } from 'react'
import PropTypes from 'prop-types'
import { useValidatedForm } from '../hooks/useValidatedForm.js'
import { TIME_SLOTS, getTodayDateString, sortRoomsByName } from '../utils/apiClient.js'
import { validateReservationField, validateReservationForm } from '../utils/formValidation.js'

const FIELD_ORDER = ['roomId', 'studentId', 'date', 'timeSlot']

function ReservationForm ({
  rooms,
  students,
  lockedStudent = null,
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
  const roomIdInputId = `${formId}-room`
  const studentIdInputId = `${formId}-student`
  const dateInputId = `${formId}-date`
  const slotInputId = `${formId}-slot`
  const isGroupInputId = `${formId}-is-group`

  const isEditing = Boolean(initialData)
  const sortedRooms = useMemo(() => sortRoomsByName(rooms), [rooms])

  const initialValues = {
    roomId: initialData?.roomId ?? defaultValues?.roomId ?? '',
    studentId: lockedStudent?._id ?? initialData?.studentId ?? defaultValues?.studentId ?? '',
    date: initialData?.date ?? defaultValues?.date ?? getTodayDateString(),
    timeSlot: initialData?.timeSlot ?? defaultValues?.timeSlot ?? '',
    isGroup: Boolean(initialData?.isGroup ?? defaultValues?.isGroup ?? false)
  }

  const handleValidSubmit = useCallback((values) => {
    onSubmit({
      roomId: values.roomId,
      studentId: lockedStudent ? lockedStudent._id : values.studentId,
      date: values.date.trim(),
      timeSlot: values.timeSlot,
      isGroup: Boolean(values.isGroup)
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
    validateField: validateReservationField,
    validateAll: validateReservationForm,
    onSubmit: handleValidSubmit,
    onValuesChange: onClearError
  })

  return (
    <section className="surface-panel form-panel" aria-labelledby={headingId}>
      <div className="panel-header">
        <h2 id={headingId} className="panel-title">
          {isEditing ? 'Modifier la réservation' : 'Nouvelle réservation'}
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
            <label htmlFor={roomIdInputId} className="form-label">
              Salle d'étude <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              ref={registerRef('roomId')}
              id={roomIdInputId}
              name="roomId"
              autoComplete="off"
              className={errors.roomId ? 'form-control form-control--invalid' : 'form-control'}
              required
              value={values.roomId}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.roomId ? 'true' : undefined}
              aria-describedby={errors.roomId ? `${roomIdInputId}-error ${roomIdInputId}-help` : `${roomIdInputId}-help`}
            >
              <option value="">Sélectionner une salle...</option>
              {sortedRooms.map((room) => (
                <option key={room._id} value={room._id}>
                  {room.name} ({room.capacity} places)
                </option>
              ))}
            </select>
            <span id={`${roomIdInputId}-help`} className="form-hint">
              Choisissez la salle à réserver.
            </span>
            {errors.roomId ? (
              <p id={`${roomIdInputId}-error`} className="form-error" role="alert">
                {errors.roomId}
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
                  Réservation enregistrée pour votre compte étudiant.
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
                  Étudiant responsable de la réservation.
                </span>
                {errors.studentId ? (
                  <p id={`${studentIdInputId}-error`} className="form-error" role="alert">
                    {errors.studentId}
                  </p>
                ) : null}
              </>
            )}
          </div>

          <div className="form-field">
            <label htmlFor={dateInputId} className="form-label">
              Date <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <input
              ref={registerRef('date')}
              id={dateInputId}
              name="date"
              type="date"
              autoComplete="off"
              className={errors.date ? 'form-control form-control--invalid' : 'form-control'}
              required
              value={values.date}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.date ? 'true' : undefined}
              aria-describedby={errors.date ? `${dateInputId}-error ${dateInputId}-help` : `${dateInputId}-help`}
            />
            <span id={`${dateInputId}-help`} className="form-hint">
              Format attendu : AAAA-MM-JJ.
            </span>
            {errors.date ? (
              <p id={`${dateInputId}-error`} className="form-error" role="alert">
                {errors.date}
              </p>
            ) : null}
          </div>

          <div className="form-field">
            <label htmlFor={slotInputId} className="form-label">
              Créneau horaire <span className="required-mark" aria-hidden="true">*</span>
            </label>
            <select
              ref={registerRef('timeSlot')}
              id={slotInputId}
              name="timeSlot"
              autoComplete="off"
              className={errors.timeSlot ? 'form-control form-control--invalid' : 'form-control'}
              required
              value={values.timeSlot}
              onChange={handleChange}
              onBlur={handleBlur}
              aria-invalid={errors.timeSlot ? 'true' : undefined}
              aria-describedby={errors.timeSlot ? `${slotInputId}-error ${slotInputId}-help` : `${slotInputId}-help`}
            >
              <option value="">Sélectionner un créneau...</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
            <span id={`${slotInputId}-help`} className="form-hint">
              Créneau d'une heure parmi les plages disponibles.
            </span>
            {errors.timeSlot ? (
              <p id={`${slotInputId}-error`} className="form-error" role="alert">
                {errors.timeSlot}
              </p>
            ) : null}
          </div>

          <div className="form-field form-field--full">
            <div className="checkbox-row">
              <input
                id={isGroupInputId}
                name="isGroup"
                type="checkbox"
                className="form-checkbox"
                checked={Boolean(values.isGroup)}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-describedby={`${isGroupInputId}-help`}
              />
              <label htmlFor={isGroupInputId} className="checkbox-label">
                Réserver pour plusieurs (générer un code d'invitation)
              </label>
            </div>
            <span id={`${isGroupInputId}-help`} className="form-hint">
              Un code unique sera généré automatiquement. Une autre personne ne pourra réserver ce créneau qu'avec ce code.
            </span>
            {isEditing && initialData?.isGroup && initialData?.groupCode ? (
              <div className="readonly-code-box">
                <span className="readonly-code-label">Code d'invitation actuel :</span>
                <code className="group-code-pill">{initialData.groupCode}</code>
              </div>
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
                : 'Confirmer la réservation'}
          </button>
        </div>
      </form>
    </section>
  )
}

ReservationForm.propTypes = {
  rooms: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      capacity: PropTypes.number.isRequired
    })
  ).isRequired,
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
  initialData: PropTypes.shape({
    _id: PropTypes.string.isRequired,
    roomId: PropTypes.string.isRequired,
    studentId: PropTypes.string.isRequired,
    date: PropTypes.string.isRequired,
    timeSlot: PropTypes.string.isRequired,
    isGroup: PropTypes.bool,
    groupCode: PropTypes.string
  }),
  defaultValues: PropTypes.shape({
    roomId: PropTypes.string,
    studentId: PropTypes.string,
    date: PropTypes.string,
    timeSlot: PropTypes.string,
    isGroup: PropTypes.bool
  }),
  submitting: PropTypes.bool,
  submitError: PropTypes.string,
  onClearError: PropTypes.func,
  onSubmit: PropTypes.func.isRequired,
  onCancel: PropTypes.func.isRequired
}

export default ReservationForm

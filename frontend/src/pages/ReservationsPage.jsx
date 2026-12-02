import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import ReservationForm from '../components/ReservationForm.jsx'
import ReservationList from '../components/ReservationList.jsx'
import ViewToggle from '../components/ViewToggle.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { useReservations } from '../hooks/useReservations.js'
import { useRooms } from '../hooks/useRooms.js'
import { useStudents } from '../hooks/useStudents.js'
import { TIME_SLOTS } from '../utils/apiClient.js'
import { formatApiErrorMessage } from '../utils/formValidation.js'

function ReservationsPage () {
  const location = useLocation()
  const navigate = useNavigate()
  const routePrefill = location.state?.prefill || null

  const { mode, currentStudent } = useRole()
  const isStudentMode = mode === 'student'

  const {
    reservations,
    loading,
    mutating,
    error,
    reload,
    createReservation,
    updateReservation,
    deleteReservation,
    clearError
  } = useReservations()
  const { rooms } = useRooms()
  const { students } = useStudents({ enabled: !isStudentMode })

  const [searchTerm, setSearchTerm] = useState('')
  const [roomFilter, setRoomFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [slotFilter, setSlotFilter] = useState('')
  const [viewMode, setViewMode] = useState('card')

  const [formOpen, setFormOpen] = useState(() => Boolean(routePrefill))
  const [editingReservation, setEditingReservation] = useState(null)
  const [prefillValues, setPrefillValues] = useState(() => routePrefill)
  const [prefillKey, setPrefillKey] = useState(
    () => (routePrefill ? JSON.stringify(routePrefill) : 'create-reservation')
  )
  const [formError, setFormError] = useState('')
  const [deletingReservation, setDeletingReservation] = useState(null)
  const [actionError, setActionError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  useEffect(() => {
    if (routePrefill) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [routePrefill, location.pathname, navigate])

  const roomById = useMemo(
    () => new Map(rooms.map((room) => [room._id, room.name])),
    [rooms]
  )

  const studentById = useMemo(() => {
    const map = new Map(students.map((student) => [student._id, student.name]))
    if (currentStudent?._id) {
      map.set(currentStudent._id, currentStudent.name)
    }
    return map
  }, [students, currentStudent])

  const scopedReservations = useMemo(() => {
    if (!isStudentMode) return reservations
    if (!currentStudent?._id) return []
    return reservations.filter((item) => item.studentId === currentStudent._id)
  }, [reservations, isStudentMode, currentStudent])

  const enrichedReservations = useMemo(() => (
    scopedReservations.map((reservation) => ({
      ...reservation,
      roomName: roomById.get(reservation.roomId) || reservation.roomId,
      studentName: studentById.get(reservation.studentId) || reservation.studentId
    }))
  ), [scopedReservations, roomById, studentById])

  const filteredReservations = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()

    return enrichedReservations.filter((item) => {
      const matchesSearch = !query || (
        item.roomName.toLowerCase().includes(query) ||
        item.studentName.toLowerCase().includes(query) ||
        item.date.includes(query) ||
        item.timeSlot.includes(query)
      )
      const matchesRoom = !roomFilter || item.roomId === roomFilter
      const matchesDate = !dateFilter || item.date === dateFilter
      const matchesSlot = !slotFilter || item.timeSlot === slotFilter
      return matchesSearch && matchesRoom && matchesDate && matchesSlot
    })
  }, [enrichedReservations, searchTerm, roomFilter, dateFilter, slotFilter])

  const hasFilters = Boolean(searchTerm.trim() || roomFilter || dateFilter || slotFilter)

  function handleReset () {
    setSearchTerm('')
    setRoomFilter('')
    setDateFilter('')
    setSlotFilter('')
  }

  function handleOpenCreate () {
    setEditingReservation(null)
    setPrefillValues(null)
    setPrefillKey('create-reservation')
    setFormError('')
    setActionError('')
    setStatusMessage('')
    clearError()
    setFormOpen(true)
  }

  function handleOpenEdit (reservation) {
    setEditingReservation(reservation)
    setPrefillValues(null)
    setFormError('')
    setActionError('')
    setStatusMessage('')
    clearError()
    setFormOpen(true)
  }

  function handleCloseForm () {
    setFormOpen(false)
    setEditingReservation(null)
    setPrefillValues(null)
    setFormError('')
  }

  async function handleFormSubmit (payload) {
    setFormError('')
    const roomLabel = roomById.get(payload.roomId) || 'la salle'
    try {
      if (editingReservation) {
        await updateReservation(editingReservation._id, payload)
        setStatusMessage(
          `La réservation de « ${roomLabel} » le ${payload.date} à ${payload.timeSlot} a été modifiée.`
        )
      } else {
        await createReservation(payload)
        setStatusMessage(
          `La réservation de « ${roomLabel} » le ${payload.date} à ${payload.timeSlot} a été créée.`
        )
      }
      handleCloseForm()
    } catch (err) {
      setFormError(formatApiErrorMessage(err))
      clearError()
    }
  }

  async function handleConfirmDelete () {
    if (!deletingReservation) return
    const target = deletingReservation
    setActionError('')
    setStatusMessage('')
    try {
      await deleteReservation(target._id)
      if (editingReservation?._id === target._id) {
        handleCloseForm()
      }
      setDeletingReservation(null)
      setStatusMessage(
        `La réservation de « ${target.roomName} » le ${target.date} à ${target.timeSlot} a été annulée.`
      )
    } catch (err) {
      setDeletingReservation(null)
      setActionError(formatApiErrorMessage(err))
      clearError()
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title={isStudentMode ? 'Mes réservations' : 'Réservations'}
        subtitle={
          isStudentMode
            ? 'Consultez, créez et modifiez vos réservations par salle, date et créneau horaire.'
            : 'Consultez, créez et modifiez les réservations par salle, date et créneau horaire.'
        }
        actions={(
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
          >
            + Ajouter une réservation
          </button>
        )}
      />

      {statusMessage ? (
        <AlertBanner
          variant="success"
          message={statusMessage}
          onDismiss={() => setStatusMessage('')}
        />
      ) : null}

      {actionError ? (
        <AlertBanner
          message={actionError}
          onDismiss={() => setActionError('')}
        />
      ) : null}

      {formOpen ? (
        <ReservationForm
          key={editingReservation ? editingReservation._id : prefillKey}
          rooms={rooms}
          students={students}
          lockedStudent={isStudentMode ? currentStudent : null}
          initialData={editingReservation}
          defaultValues={prefillValues}
          submitting={mutating}
          submitError={formError || null}
          onClearError={() => setFormError('')}
          onSubmit={handleFormSubmit}
          onCancel={handleCloseForm}
        />
      ) : null}

      <div className="filter-panel">
        <div className="filter-grid filter-grid--4">
          <div className="form-field">
            <label htmlFor="reservation-search" className="form-label">
              Rechercher
            </label>
            <input
              id="reservation-search"
              type="search"
              className="form-control"
              placeholder={isStudentMode ? 'Salle, date, créneau...' : 'Salle, étudiant...'}
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="reservation-room" className="form-label">
              Salle
            </label>
            <select
              id="reservation-room"
              className="form-control"
              value={roomFilter}
              onChange={(event) => setRoomFilter(event.target.value)}
            >
              <option value="">Toutes les salles</option>
              {rooms.map((room) => (
                <option key={room._id} value={room._id}>
                  {room.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="reservation-date" className="form-label">
              Date
            </label>
            <input
              id="reservation-date"
              type="date"
              className="form-control"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="reservation-slot" className="form-label">
              Créneau
            </label>
            <select
              id="reservation-slot"
              className="form-control"
              value={slotFilter}
              onChange={(event) => setSlotFilter(event.target.value)}
            >
              <option value="">Tous les créneaux</option>
              {TIME_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasFilters ? (
          <div className="filter-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <AlertBanner
          message={error}
          onRetry={reload}
          onDismiss={clearError}
        />
      ) : null}

      <section aria-labelledby="reservations-results-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="reservations-results-heading" className="panel-title">
            Résultats ({filteredReservations.length})
          </h2>
          <ViewToggle viewMode={viewMode} onChange={setViewMode} />
        </div>

        <div className="panel-body">
          {loading ? (
            <p className="loading-text">Chargement des réservations...</p>
          ) : filteredReservations.length === 0 ? (
            <EmptyState
              title="Aucune réservation trouvée"
              description={
                hasFilters
                  ? 'Aucune réservation ne correspond aux filtres sélectionnés.'
                  : isStudentMode
                    ? 'Vous n\'avez aucune réservation enregistrée pour le moment.'
                    : 'Aucune réservation n\'est actuellement enregistrée.'
              }
            />
          ) : (
            <ReservationList
              reservations={filteredReservations}
              viewMode={viewMode}
              onEdit={handleOpenEdit}
              onDelete={setDeletingReservation}
              disabled={mutating}
            />
          )}
        </div>
      </section>

      <ConfirmDialog
        isOpen={Boolean(deletingReservation)}
        title="Supprimer cette réservation ?"
        message={
          deletingReservation
            ? `Voulez-vous vraiment annuler la réservation de « ${deletingReservation.roomName} » pour ${deletingReservation.studentName} le ${deletingReservation.date} à ${deletingReservation.timeSlot} ?`
            : ''
        }
        confirmLabel="Supprimer"
        loading={mutating}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingReservation(null)}
      />
    </div>
  )
}

export default ReservationsPage

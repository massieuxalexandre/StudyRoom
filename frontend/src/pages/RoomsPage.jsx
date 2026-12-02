import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import RoomForm from '../components/RoomForm.jsx'
import RoomList from '../components/RoomList.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { useRooms } from '../hooks/useRooms.js'
import { sortRoomsByName } from '../utils/apiClient.js'
import { formatApiErrorMessage } from '../utils/formValidation.js'

function RoomsPage () {
  const navigate = useNavigate()
  const { mode } = useRole()
  const isReadOnly = mode === 'student'

  const {
    rooms,
    loading,
    mutating,
    error,
    reload,
    createRoom,
    updateRoom,
    deleteRoom,
    clearError
  } = useRooms()

  const [searchTerm, setSearchTerm] = useState('')
  const [minCapacity, setMinCapacity] = useState('')

  const [formOpen, setFormOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState(null)
  const [formError, setFormError] = useState('')
  const [deletingRoom, setDeletingRoom] = useState(null)
  const [actionError, setActionError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const filteredRooms = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    const capacityLimit = minCapacity ? Number.parseInt(minCapacity, 10) : 0

    const matching = rooms.filter((room) => {
      const matchesName = !query || room.name.toLowerCase().includes(query)
      const matchesCapacity = !capacityLimit || room.capacity >= capacityLimit
      return matchesName && matchesCapacity
    })

    return sortRoomsByName(matching)
  }, [rooms, searchTerm, minCapacity])

  const hasFilters = Boolean(searchTerm.trim() || minCapacity)

  function handleReset () {
    setSearchTerm('')
    setMinCapacity('')
  }

  function handleOpenCreate () {
    setEditingRoom(null)
    setFormError('')
    setActionError('')
    setStatusMessage('')
    clearError()
    setFormOpen(true)
  }

  function handleOpenEdit (room) {
    setEditingRoom(room)
    setFormError('')
    setActionError('')
    setStatusMessage('')
    clearError()
    setFormOpen(true)
  }

  function handleCloseForm () {
    setFormOpen(false)
    setEditingRoom(null)
    setFormError('')
  }

  function handleViewAvailability (room) {
    navigate('/availability', {
      state: { roomId: room._id }
    })
  }

  async function handleFormSubmit (payload) {
    setFormError('')
    try {
      if (editingRoom) {
        await updateRoom(editingRoom._id, payload)
        setStatusMessage(`Room "${payload.name}" has been updated.`)
      } else {
        await createRoom(payload)
        setStatusMessage(`Room "${payload.name}" has been added.`)
      }
      handleCloseForm()
    } catch (err) {
      setFormError(formatApiErrorMessage(err))
      clearError()
    }
  }

  async function handleConfirmDelete () {
    if (!deletingRoom) return
    const targetRoom = deletingRoom
    setActionError('')
    setStatusMessage('')
    try {
      await deleteRoom(targetRoom._id)
      if (editingRoom?._id === targetRoom._id) {
        handleCloseForm()
      }
      setDeletingRoom(null)
      setStatusMessage(`Room "${targetRoom.name}" has been deleted.`)
    } catch (err) {
      setDeletingRoom(null)
      setActionError(formatApiErrorMessage(err))
      clearError()
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Study rooms"
        subtitle={
          isReadOnly
            ? 'Browse study rooms and check their available time slots.'
            : 'Browse, add, and manage rooms available for study sessions.'
        }
        actions={
          isReadOnly
            ? null
            : (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleOpenCreate}
                >
                  + Add room
                </button>
              )
        }
      />

      {!isReadOnly && statusMessage ? (
        <AlertBanner
          variant="success"
          message={statusMessage}
          onDismiss={() => setStatusMessage('')}
        />
      ) : null}

      {!isReadOnly && actionError ? (
        <AlertBanner
          message={actionError}
          onDismiss={() => setActionError('')}
        />
      ) : null}

      {!isReadOnly && formOpen ? (
        <RoomForm
          key={editingRoom ? editingRoom._id : 'create-room'}
          initialData={editingRoom}
          submitting={mutating}
          submitError={formError || null}
          onClearError={() => setFormError('')}
          onSubmit={handleFormSubmit}
          onCancel={handleCloseForm}
        />
      ) : null}

      <div className="filter-panel">
        <div className="filter-grid">
          <div className="form-field">
            <label htmlFor="room-search" className="form-label">
              Search rooms
            </label>
            <input
              id="room-search"
              type="search"
              className="form-control"
              placeholder="Room name..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="room-min-capacity" className="form-label">
              Minimum capacity
            </label>
            <input
              id="room-min-capacity"
              type="number"
              min="1"
              max="1000"
              className="form-control"
              placeholder="e.g. 6"
              value={minCapacity}
              onChange={(event) => setMinCapacity(event.target.value)}
            />
          </div>

          {hasFilters ? (
            <div className="filter-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
              >
                Reset
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {error ? (
        <AlertBanner
          message={error}
          onRetry={reload}
          onDismiss={clearError}
        />
      ) : null}

      <section aria-labelledby="rooms-results-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="rooms-results-heading" className="panel-title">
            Results ({filteredRooms.length})
          </h2>
        </div>

        <div className="panel-body">
          {loading ? (
            <p className="loading-text">Loading rooms...</p>
          ) : filteredRooms.length === 0 ? (
            <EmptyState
              title="No rooms found"
              description={
                hasFilters
                  ? 'Try adjusting your search criteria.'
                  : 'No rooms are currently registered.'
              }
            />
          ) : (
            <RoomList
              rooms={filteredRooms}
              readOnly={isReadOnly}
              onEdit={isReadOnly ? null : handleOpenEdit}
              onDelete={isReadOnly ? null : setDeletingRoom}
              onViewAvailability={isReadOnly ? handleViewAvailability : null}
              disabled={mutating}
            />
          )}
        </div>
      </section>

      {!isReadOnly ? (
        <ConfirmDialog
          isOpen={Boolean(deletingRoom)}
          title="Delete this room?"
          message={
            deletingRoom
              ? `Are you sure you want to delete room "${deletingRoom.name}" (${deletingRoom.capacity} ${deletingRoom.capacity > 1 ? 'seats' : 'seat'})? This action cannot be undone.`
              : ''
          }
          loading={mutating}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeletingRoom(null)}
        />
      ) : null}
    </div>
  )
}

export default RoomsPage

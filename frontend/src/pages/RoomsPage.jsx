import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import RoomForm from '../components/RoomForm.jsx'
import RoomList from '../components/RoomList.jsx'
import ViewToggle from '../components/ViewToggle.jsx'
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
  const [viewMode, setViewMode] = useState('card')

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
        setStatusMessage(`La salle « ${payload.name} » a été modifiée.`)
      } else {
        await createRoom(payload)
        setStatusMessage(`La salle « ${payload.name} » a été ajoutée.`)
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
      setStatusMessage(`La salle « ${targetRoom.name} » a été supprimée.`)
    } catch (err) {
      setDeletingRoom(null)
      setActionError(formatApiErrorMessage(err))
      clearError()
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Salles d'étude"
        subtitle={
          isReadOnly
            ? 'Consultez les salles d\'étude et vérifiez leurs créneaux disponibles.'
            : 'Consultez, ajoutez et gérez les salles disponibles pour les séances de travail.'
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
                  + Ajouter une salle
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
              Rechercher une salle
            </label>
            <input
              id="room-search"
              type="search"
              className="form-control"
              placeholder="Nom de salle..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="room-min-capacity" className="form-label">
              Capacité minimale
            </label>
            <input
              id="room-min-capacity"
              type="number"
              min="1"
              max="1000"
              className="form-control"
              placeholder="Ex. 6"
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
                Réinitialiser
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
            Résultats ({filteredRooms.length})
          </h2>
          <ViewToggle viewMode={viewMode} onChange={setViewMode} />
        </div>

        <div className="panel-body">
          {loading ? (
            <p className="loading-text">Chargement des salles...</p>
          ) : filteredRooms.length === 0 ? (
            <EmptyState
              title="Aucune salle trouvée"
              description={
                hasFilters
                  ? 'Essayez de modifier vos critères de recherche.'
                  : 'Aucune salle n\'est actuellement enregistrée.'
              }
            />
          ) : (
            <RoomList
              rooms={filteredRooms}
              viewMode={viewMode}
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
          title="Supprimer cette salle ?"
          message={
            deletingRoom
              ? `Voulez-vous vraiment supprimer la salle « ${deletingRoom.name} » (${deletingRoom.capacity} places) ? Cette action est irréversible.`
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

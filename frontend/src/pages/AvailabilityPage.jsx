import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useAvailability } from '../hooks/useAvailability.js'
import { useRooms } from '../hooks/useRooms.js'
import { getTodayDateString, sortRoomsByName } from '../utils/apiClient.js'

function AvailabilityPage () {
  const location = useLocation()
  const navigate = useNavigate()
  const routeRoomId = location.state?.roomId || ''

  const { rooms, loading: roomsLoading, error: roomsError, reload: reloadRooms } = useRooms()
  const sortedRooms = useMemo(() => sortRoomsByName(rooms), [rooms])
  const [selectedRoomId, setSelectedRoomId] = useState(() => routeRoomId)
  const [selectedDate, setSelectedDate] = useState(getTodayDateString)

  useEffect(() => {
    if (routeRoomId) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [routeRoomId, location.pathname, navigate])

  const activeRoomId = useMemo(() => {
    if (selectedRoomId && (roomsLoading || sortedRooms.some((room) => room._id === selectedRoomId))) {
      return selectedRoomId
    }
    return sortedRooms[0]?._id || ''
  }, [sortedRooms, roomsLoading, selectedRoomId])

  const activeRoom = useMemo(
    () => sortedRooms.find((room) => room._id === activeRoomId) || null,
    [sortedRooms, activeRoomId]
  )

  const {
    slots,
    loading: slotsLoading,
    error: slotsError,
    reload: reloadSlots
  } = useAvailability(activeRoomId, selectedDate)

  const availableCount = useMemo(
    () => slots.filter((slot) => slot.available).length,
    [slots]
  )

  const combinedError = roomsError || slotsError

  function handleRetry () {
    if (roomsError) {
      reloadRooms()
    } else {
      reloadSlots()
    }
  }

  function handleReserveSlot (timeSlot) {
    navigate('/reservations', {
      state: {
        prefill: {
          roomId: activeRoomId,
          date: selectedDate,
          timeSlot
        }
      }
    })
  }

  function handleJoinGroupSlot () {
    navigate('/reservations', {
      state: {
        openJoin: true
      }
    })
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Disponibilités des salles"
        subtitle="Sélectionnez une salle et une date pour consulter les créneaux horaires libres."
      />

      <div className="filter-panel">
        <div className="filter-grid">
          <div className="form-field">
            <label htmlFor="availability-room" className="form-label">
              Salle d'étude
            </label>
            <select
              id="availability-room"
              className="form-control"
              value={activeRoomId}
              disabled={roomsLoading || sortedRooms.length === 0}
              onChange={(event) => setSelectedRoomId(event.target.value)}
            >
              {sortedRooms.length === 0 ? (
                <option value="">Aucune salle disponible</option>
              ) : (
                sortedRooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    {room.name} ({room.capacity} places)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="availability-date" className="form-label">
              Date
            </label>
            <input
              id="availability-date"
              type="date"
              className="form-control"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
            />
          </div>
        </div>
      </div>

      {combinedError ? <AlertBanner message={combinedError} onRetry={handleRetry} /> : null}

      <section aria-labelledby="availability-results-heading" className="surface-panel">
        <div className="panel-header">
          <div>
            <h2 id="availability-results-heading" className="panel-title">
              {activeRoom ? `${activeRoom.name} : créneaux du ${selectedDate}` : 'Créneaux horaires'}
            </h2>
          </div>
          {slots.length > 0 ? (
            <span className="panel-count-text">
              {availableCount} disponible{availableCount > 1 ? 's' : ''} / {slots.length}
            </span>
          ) : null}
        </div>

        <div className="panel-body">
          {roomsLoading || slotsLoading ? (
            <p className="loading-text">Chargement des disponibilités...</p>
          ) : !activeRoomId ? (
            <EmptyState
              title="Aucune salle sélectionnée"
              description="Ajoutez ou sélectionnez une salle pour afficher ses disponibilités."
            />
          ) : slots.length === 0 ? (
            <EmptyState
              title="Aucun créneau affiché"
              description="Vérifiez la date sélectionnée ou réessayez."
            />
          ) : (
            <ul className="slots-grid">
              {slots.map((slot) => {
                const isGroupSlot = !slot.available && Boolean(slot.isGroup)
                const cardClass = slot.available
                  ? 'slot-card slot-card--available'
                  : isGroupSlot
                    ? 'slot-card slot-card--group'
                    : 'slot-card slot-card--reserved'

                return (
                  <li key={slot.timeSlot} className={cardClass}>
                    <div className="slot-card-top">
                      <span className="slot-time">{slot.timeSlot}</span>
                      {slot.available ? (
                        <span className="slot-status slot-status--available">Disponible</span>
                      ) : isGroupSlot ? (
                        <span className="slot-status slot-status--group">
                          Groupe ({slot.participantCount ?? 0}/{activeRoom?.capacity ?? '?'} pl.)
                        </span>
                      ) : (
                        <span className="slot-status slot-status--reserved">Réservé</span>
                      )}
                    </div>
                    {slot.available ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm slot-card-action"
                        onClick={() => handleReserveSlot(slot.timeSlot)}
                        aria-label={`Réserver ce créneau (${activeRoom?.name || 'salle'} le ${selectedDate} à ${slot.timeSlot})`}
                      >
                        Réserver ce créneau
                      </button>
                    ) : isGroupSlot ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm slot-card-action"
                        onClick={handleJoinGroupSlot}
                        aria-label={`Rejoindre avec un code (${activeRoom?.name || 'salle'} le ${selectedDate} à ${slot.timeSlot})`}
                      >
                        Rejoindre avec un code
                      </button>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

export default AvailabilityPage

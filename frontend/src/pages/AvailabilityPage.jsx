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
        title="Room availability"
        subtitle="Select a room and a date to view available time slots."
      />

      <div className="filter-panel">
        <div className="filter-grid">
          <div className="form-field">
            <label htmlFor="availability-room" className="form-label">
              Study room
            </label>
            <select
              id="availability-room"
              className="form-control"
              value={activeRoomId}
              disabled={roomsLoading || sortedRooms.length === 0}
              onChange={(event) => setSelectedRoomId(event.target.value)}
            >
              {sortedRooms.length === 0 ? (
                <option value="">No room available</option>
              ) : (
                sortedRooms.map((room) => (
                  <option key={room._id} value={room._id}>
                    {room.name} ({room.capacity} {room.capacity > 1 ? 'seats' : 'seat'})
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
              {activeRoom ? `${activeRoom.name}: time slots for ${selectedDate}` : 'Time slots'}
            </h2>
          </div>
          {slots.length > 0 ? (
            <span className="panel-count-text">
              {availableCount} available / {slots.length}
            </span>
          ) : null}
        </div>

        <div className="panel-body">
          {roomsLoading || slotsLoading ? (
            <p className="loading-text">Loading availability...</p>
          ) : !activeRoomId ? (
            <EmptyState
              title="No room selected"
              description="Add or select a room to view its availability."
            />
          ) : slots.length === 0 ? (
            <EmptyState
              title="No time slots displayed"
              description="Check the selected date or try again."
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
                        <span className="slot-status slot-status--available">Available</span>
                      ) : isGroupSlot ? (
                        <span className="slot-status slot-status--group">
                          Group ({slot.participantCount ?? 0}/{activeRoom?.capacity ?? '?'} seats)
                        </span>
                      ) : (
                        <span className="slot-status slot-status--reserved">Booked</span>
                      )}
                    </div>
                    {slot.available ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm slot-card-action"
                        onClick={() => handleReserveSlot(slot.timeSlot)}
                        aria-label={`Reserve this slot (${activeRoom?.name || 'room'} on ${selectedDate} at ${slot.timeSlot})`}
                      >
                        Reserve this slot
                      </button>
                    ) : isGroupSlot ? (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm slot-card-action"
                        onClick={handleJoinGroupSlot}
                        aria-label={`Join with a code (${activeRoom?.name || 'room'} on ${selectedDate} at ${slot.timeSlot})`}
                      >
                        Join with a code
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

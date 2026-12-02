import { useMemo, useState } from 'react'
import AlertBanner from '../components/AlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import ViewToggle from '../components/ViewToggle.jsx'
import { useReservations } from '../hooks/useReservations.js'
import { useRooms } from '../hooks/useRooms.js'
import { useStudents } from '../hooks/useStudents.js'
import { TIME_SLOTS } from '../utils/apiClient.js'

function ReservationsPage () {
  const { reservations, loading, error, reload } = useReservations()
  const { rooms } = useRooms()
  const { students } = useStudents()

  const [searchTerm, setSearchTerm] = useState('')
  const [roomFilter, setRoomFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [slotFilter, setSlotFilter] = useState('')
  const [viewMode, setViewMode] = useState('card')

  const roomById = useMemo(
    () => new Map(rooms.map((room) => [room._id, room.name])),
    [rooms]
  )

  const studentById = useMemo(
    () => new Map(students.map((student) => [student._id, student.name])),
    [students]
  )

  const enrichedReservations = useMemo(() => (
    reservations.map((reservation) => ({
      ...reservation,
      roomName: roomById.get(reservation.roomId) || reservation.roomId,
      studentName: studentById.get(reservation.studentId) || reservation.studentId
    }))
  ), [reservations, roomById, studentById])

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

  return (
    <div className="page-stack">
      <PageHeader
        title="Réservations"
        subtitle="Consultez les réservations actives par salle, date et créneau horaire."
      />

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
              placeholder="Salle, étudiant..."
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

      {error ? <AlertBanner message={error} onRetry={reload} /> : null}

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
                  : 'Aucune réservation n\'est actuellement enregistrée.'
              }
            />
          ) : viewMode === 'card' ? (
            <ul className="card-grid">
              {filteredReservations.map((reservation) => (
                <li key={reservation._id} className="entity-card">
                  <div className="entity-card-header">
                    <h3 className="entity-card-title">{reservation.roomName}</h3>
                    <span className="badge badge--violet">{reservation.timeSlot}</span>
                  </div>
                  <p className="entity-card-subtitle">
                    Étudiant : {reservation.studentName}
                  </p>
                  <p className="entity-card-meta">Date : {reservation.date}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <caption className="visually-hidden">Liste des réservations</caption>
                <thead>
                  <tr>
                    <th scope="col">Salle</th>
                    <th scope="col">Étudiant</th>
                    <th scope="col">Date</th>
                    <th scope="col">Créneau</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReservations.map((reservation) => (
                    <tr key={reservation._id}>
                      <td className="cell-strong">{reservation.roomName}</td>
                      <td>{reservation.studentName}</td>
                      <td>{reservation.date}</td>
                      <td>
                        <span className="badge badge--violet">{reservation.timeSlot}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default ReservationsPage

import PropTypes from 'prop-types'
import GroupCodeBadge from './GroupCodeBadge.jsx'
import ResourceList from './ResourceList.jsx'

function renderReservationMode (reservation) {
  if (reservation.isGroup && reservation.groupCode) {
    return <GroupCodeBadge groupCode={reservation.groupCode} />
  }
  if (reservation.isGroup) {
    return <span className="badge badge--accent">Groupe</span>
  }
  return <span className="badge badge--neutral">Solo</span>
}

const RESERVATION_COLUMNS = [
  {
    key: 'room',
    header: 'Salle',
    cellClassName: 'cell-strong',
    render: (reservation) => reservation.roomName
  },
  {
    key: 'student',
    header: 'Étudiant',
    render: (reservation) => reservation.studentName
  },
  {
    key: 'date',
    header: 'Date',
    render: (reservation) => reservation.date
  },
  {
    key: 'timeSlot',
    header: 'Créneau',
    render: (reservation) => (
      <span className="badge badge--accent">{reservation.timeSlot}</span>
    )
  },
  {
    key: 'mode',
    header: 'Mode / Code',
    render: renderReservationMode
  }
]

function ReservationList ({ reservations, viewMode, onEdit, onDelete, disabled = false }) {
  return (
    <ResourceList
      items={reservations}
      viewMode={viewMode}
      caption="Liste des réservations"
      columns={RESERVATION_COLUMNS}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(reservation) => (
        `la réservation de ${reservation.roomName} le ${reservation.date} à ${reservation.timeSlot}`
      )}
      disabled={disabled}
      renderCard={(reservation) => (
        <>
          <div className="entity-card-header">
            <h3 className="entity-card-title">{reservation.roomName}</h3>
            <span className="badge badge--accent">{reservation.timeSlot}</span>
          </div>
          <p className="entity-card-subtitle">
            Étudiant : {reservation.studentName}
          </p>
          <p className="entity-card-meta">Date : {reservation.date}</p>
          {reservation.isGroup ? (
            <div className="entity-card-group-row">
              {renderReservationMode(reservation)}
            </div>
          ) : null}
        </>
      )}
    />
  )
}

ReservationList.propTypes = {
  reservations: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      roomId: PropTypes.string.isRequired,
      studentId: PropTypes.string.isRequired,
      roomName: PropTypes.string.isRequired,
      studentName: PropTypes.string.isRequired,
      date: PropTypes.string.isRequired,
      timeSlot: PropTypes.string.isRequired,
      isGroup: PropTypes.bool,
      groupCode: PropTypes.string
    })
  ).isRequired,
  viewMode: PropTypes.oneOf(['card', 'list']).isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}

export default ReservationList

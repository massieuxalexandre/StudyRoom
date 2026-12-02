import PropTypes from 'prop-types'
import GroupCodeBadge from './GroupCodeBadge.jsx'
import ResourceList from './ResourceList.jsx'

function renderReservationMode (reservation) {
  if (reservation.isGroup && reservation.groupCode) {
    return <GroupCodeBadge groupCode={reservation.groupCode} />
  }
  if (reservation.isGroup) {
    return 'Groupe'
  }
  return 'Solo'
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
    render: (reservation) => reservation.timeSlot
  },
  {
    key: 'mode',
    header: 'Mode / Code',
    render: renderReservationMode
  }
]

function ReservationList ({ reservations, onEdit, onDelete, disabled = false }) {
  return (
    <ResourceList
      items={reservations}
      caption="Liste des réservations"
      columns={RESERVATION_COLUMNS}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(reservation) => (
        `la réservation de ${reservation.roomName} le ${reservation.date} à ${reservation.timeSlot}`
      )}
      disabled={disabled}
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
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}

export default ReservationList

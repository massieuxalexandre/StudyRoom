import PropTypes from 'prop-types'
import ResourceList from './ResourceList.jsx'

const ROOM_COLUMNS = [
  {
    key: 'name',
    header: 'Nom',
    cellClassName: 'cell-strong',
    render: (room) => room.name
  },
  {
    key: 'capacity',
    header: 'Capacité',
    render: (room) => (
      <span className="badge badge--violet">
        {room.capacity} {room.capacity > 1 ? 'places' : 'place'}
      </span>
    )
  },
  {
    key: 'id',
    header: 'Identifiant',
    cellClassName: 'cell-mono',
    render: (room) => room._id
  }
]

function RoomList ({ rooms, viewMode, onEdit, onDelete, disabled = false }) {
  return (
    <ResourceList
      items={rooms}
      viewMode={viewMode}
      caption="Liste des salles d'étude"
      columns={ROOM_COLUMNS}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(room) => `la salle ${room.name}`}
      disabled={disabled}
      renderCard={(room) => (
        <>
          <div className="entity-card-header">
            <h3 className="entity-card-title">{room.name}</h3>
            <span className="badge badge--violet">
              {room.capacity} {room.capacity > 1 ? 'places' : 'place'}
            </span>
          </div>
          <p className="entity-card-meta">Identifiant : {room._id}</p>
        </>
      )}
    />
  )
}

RoomList.propTypes = {
  rooms: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      capacity: PropTypes.number.isRequired
    })
  ).isRequired,
  viewMode: PropTypes.oneOf(['card', 'list']).isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}

export default RoomList

import { useMemo } from 'react'
import PropTypes from 'prop-types'
import ResourceList from './ResourceList.jsx'

const BASE_ROOM_COLUMNS = [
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
      <span className="badge badge--accent">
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

function RoomList ({
  rooms,
  viewMode,
  onEdit = null,
  onDelete = null,
  onViewAvailability = null,
  readOnly = false,
  disabled = false
}) {
  const columns = useMemo(() => {
    if (!onViewAvailability) return BASE_ROOM_COLUMNS
    return [
      ...BASE_ROOM_COLUMNS,
      {
        key: 'availability',
        header: 'Disponibilités',
        cellClassName: 'table-actions-cell',
        render: (room) => (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onViewAvailability(room)}
            aria-label={`Voir les disponibilités de la salle ${room.name}`}
          >
            Voir les disponibilités
          </button>
        )
      }
    ]
  }, [onViewAvailability])

  return (
    <ResourceList
      items={rooms}
      viewMode={viewMode}
      caption="Liste des salles d'étude"
      columns={columns}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(room) => `la salle ${room.name}`}
      disabled={disabled}
      readOnly={readOnly}
      renderExtraActions={
        onViewAvailability
          ? (room) => (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onViewAvailability(room)}
                aria-label={`Voir les disponibilités de la salle ${room.name}`}
              >
                Voir les disponibilités
              </button>
            )
          : null
      }
      renderCard={(room) => (
        <>
          <div className="entity-card-header">
            <h3 className="entity-card-title">{room.name}</h3>
            <span className="badge badge--accent">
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
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  onViewAvailability: PropTypes.func,
  readOnly: PropTypes.bool,
  disabled: PropTypes.bool
}

export default RoomList

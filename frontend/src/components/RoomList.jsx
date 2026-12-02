import { useMemo } from 'react'
import PropTypes from 'prop-types'
import ResourceList from './ResourceList.jsx'

const BASE_ROOM_COLUMNS = [
  {
    key: 'name',
    header: 'Name',
    cellClassName: 'cell-strong',
    render: (room) => room.name
  },
  {
    key: 'capacity',
    header: 'Capacity',
    render: (room) => `${room.capacity} ${room.capacity > 1 ? 'seats' : 'seat'}`
  },
  {
    key: 'id',
    header: 'ID',
    cellClassName: 'cell-mono',
    render: (room) => room._id
  }
]

function RoomList ({
  rooms,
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
        header: 'Availability',
        cellClassName: 'table-actions-cell',
        render: (room) => (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onViewAvailability(room)}
            aria-label={`View availability for room ${room.name}`}
          >
            View availability
          </button>
        )
      }
    ]
  }, [onViewAvailability])

  return (
    <ResourceList
      items={rooms}
      caption="List of study rooms"
      columns={columns}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(room) => `room ${room.name}`}
      disabled={disabled}
      readOnly={readOnly}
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
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  onViewAvailability: PropTypes.func,
  readOnly: PropTypes.bool,
  disabled: PropTypes.bool
}

export default RoomList

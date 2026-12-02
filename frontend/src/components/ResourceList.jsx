import PropTypes from 'prop-types'

function ResourceList ({
  items,
  viewMode,
  caption,
  columns,
  renderCard,
  onEdit,
  onDelete,
  getItemLabel,
  disabled = false
}) {
  if (viewMode === 'card') {
    return (
      <ul className="card-grid">
        {items.map((item) => {
          const label = getItemLabel(item)
          return (
            <li key={item._id} className="entity-card">
              <div className="entity-card-body">
                {renderCard(item)}
              </div>
              <div className="entity-card-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => onEdit(item)}
                  disabled={disabled}
                  aria-label={`Modifier ${label}`}
                >
                  Modifier
                </button>
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={() => onDelete(item)}
                  disabled={disabled}
                  aria-label={`Supprimer ${label}`}
                >
                  Supprimer
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    )
  }

  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key} scope="col">
                {column.header}
              </th>
            ))}
            <th scope="col" className="table-actions-col">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const label = getItemLabel(item)
            return (
              <tr key={item._id}>
                {columns.map((column) => (
                  <td key={column.key} className={column.cellClassName || ''}>
                    {column.render(item)}
                  </td>
                ))}
                <td className="table-actions-cell">
                  <div className="table-actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEdit(item)}
                      disabled={disabled}
                      aria-label={`Modifier ${label}`}
                    >
                      Modifier
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onDelete(item)}
                      disabled={disabled}
                      aria-label={`Supprimer ${label}`}
                    >
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

ResourceList.propTypes = {
  items: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired
    })
  ).isRequired,
  viewMode: PropTypes.oneOf(['card', 'list']).isRequired,
  caption: PropTypes.string.isRequired,
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      key: PropTypes.string.isRequired,
      header: PropTypes.string.isRequired,
      cellClassName: PropTypes.string,
      render: PropTypes.func.isRequired
    })
  ).isRequired,
  renderCard: PropTypes.func.isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  getItemLabel: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}

export default ResourceList

import PropTypes from 'prop-types'

function ResourceList ({
  items,
  viewMode,
  caption,
  columns,
  renderCard,
  onEdit = null,
  onDelete = null,
  getItemLabel,
  disabled = false,
  readOnly = false,
  renderExtraActions = null
}) {
  const showActionsColumn = !readOnly && Boolean(onEdit || onDelete)

  if (viewMode === 'card') {
    return (
      <ul className="card-grid">
        {items.map((item) => {
          const label = getItemLabel(item)
          const extraActions = renderExtraActions ? renderExtraActions(item) : null
          const showCardActions = Boolean(extraActions) || showActionsColumn

          return (
            <li key={item._id} className="entity-card">
              <div className="entity-card-body">
                {renderCard(item)}
              </div>
              {showCardActions ? (
                <div className="entity-card-actions">
                  {extraActions}
                  {showActionsColumn && onEdit ? (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => onEdit(item)}
                      disabled={disabled}
                      aria-label={`Modifier ${label}`}
                    >
                      Modifier
                    </button>
                  ) : null}
                  {showActionsColumn && onDelete ? (
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      onClick={() => onDelete(item)}
                      disabled={disabled}
                      aria-label={`Supprimer ${label}`}
                    >
                      Supprimer
                    </button>
                  ) : null}
                </div>
              ) : null}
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
            {showActionsColumn ? (
              <th scope="col" className="table-actions-col">
                Actions
              </th>
            ) : null}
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
                {showActionsColumn ? (
                  <td className="table-actions-cell">
                    <div className="table-actions">
                      {onEdit ? (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onEdit(item)}
                          disabled={disabled}
                          aria-label={`Modifier ${label}`}
                        >
                          Modifier
                        </button>
                      ) : null}
                      {onDelete ? (
                        <button
                          type="button"
                          className="btn btn-danger-outline btn-sm"
                          onClick={() => onDelete(item)}
                          disabled={disabled}
                          aria-label={`Supprimer ${label}`}
                        >
                          Supprimer
                        </button>
                      ) : null}
                    </div>
                  </td>
                ) : null}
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
  onEdit: PropTypes.func,
  onDelete: PropTypes.func,
  getItemLabel: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  readOnly: PropTypes.bool,
  renderExtraActions: PropTypes.func
}

export default ResourceList

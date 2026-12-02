import PropTypes from 'prop-types'

function ViewToggle ({ viewMode, onChange }) {
  return (
    <div className="view-toggle" role="group" aria-label="Mode d'affichage">
      <button
        type="button"
        className={viewMode === 'card' ? 'view-toggle-btn view-toggle-btn--active' : 'view-toggle-btn'}
        aria-pressed={viewMode === 'card'}
        onClick={() => onChange('card')}
      >
        Carte
      </button>
      <button
        type="button"
        className={viewMode === 'list' ? 'view-toggle-btn view-toggle-btn--active' : 'view-toggle-btn'}
        aria-pressed={viewMode === 'list'}
        onClick={() => onChange('list')}
      >
        Liste
      </button>
    </div>
  )
}

ViewToggle.propTypes = {
  viewMode: PropTypes.oneOf(['card', 'list']).isRequired,
  onChange: PropTypes.func.isRequired
}

export default ViewToggle

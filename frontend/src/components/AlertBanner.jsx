import PropTypes from 'prop-types'

function AlertBanner ({ message, onRetry = null }) {
  return (
    <div className="alert-banner" role="alert">
      <p className="alert-banner-text">{message}</p>
      {onRetry ? (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          Réessayer
        </button>
      ) : null}
    </div>
  )
}

AlertBanner.propTypes = {
  message: PropTypes.string.isRequired,
  onRetry: PropTypes.func
}

export default AlertBanner

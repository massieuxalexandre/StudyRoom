import PropTypes from 'prop-types'

function AlertBanner ({ message, variant = 'error', onRetry = null, onDismiss = null }) {
  const isSuccess = variant === 'success'

  return (
    <div
      className={isSuccess ? 'alert-banner feedback-banner--success' : 'alert-banner'}
      role={isSuccess ? 'status' : 'alert'}
    >
      <p className="alert-banner-text">{message}</p>
      {onRetry || onDismiss ? (
        <div className="alert-banner-actions">
          {onRetry ? (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
              Réessayer
            </button>
          ) : null}
          {onDismiss ? (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={onDismiss}
              aria-label="Fermer le message"
            >
              Fermer
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

AlertBanner.propTypes = {
  message: PropTypes.string.isRequired,
  variant: PropTypes.oneOf(['error', 'success']),
  onRetry: PropTypes.func,
  onDismiss: PropTypes.func
}

export default AlertBanner
